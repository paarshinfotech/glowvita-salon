import { NextResponse } from 'next/server';
import { Types } from 'mongoose';
import AppointmentModel from "../../../../../../../../packages/lib/src/models/Appointment/Appointment.model";
import _db from '@repo/lib/db';
import { authMiddlewareCrm } from '@/middlewareCrm';
import UserModel from "../../../../../../../../packages/lib/src/models/user/User.model";
import { sendEmail } from "../../../../../../../../packages/lib/src/emailService";
import { getConfirmationTemplate, getCompletionTemplate, getInvoiceTemplate, getCancellationTemplate } from "../../../../../../../../packages/lib/src/emailTemplates";
import VendorModel from "../../../../../../../../packages/lib/src/models/Vendor/Vendor.model";
import { checkAndCreditReferralBonus } from "../../../../../../../../packages/lib/src/utils/referralWalletCredit";
import { NotificationService, SmsService } from "@repo/lib";
import pdf from 'html-pdf';
 import { chromium } from "playwright";

await _db();

export const PUT = authMiddlewareCrm(async (req, { params }) => {
    try {
        const vendorId = req.user.userId || req.user._id;
        const appointmentId = params?.id;

        if (!appointmentId) {
            return NextResponse.json(
                { success: false, message: 'Appointment ID is required' },
                { status: 400 }
            );
        }

        const requestBody = await req.json();

        // Handle both direct updates and updates in an 'updates' object
        const updateData = requestBody.updates || requestBody;

        if (!updateData || Object.keys(updateData).length === 0) {
            return NextResponse.json(
                { success: false, message: 'No update data provided' },
                { status: 400 }
            );
        }

        // Ensure the appointment exists and belongs to the vendor
        const existingAppointment = await AppointmentModel.findOne({
            _id: appointmentId,
            vendorId: vendorId
        });

        if (!existingAppointment) {
            return NextResponse.json(
                { success: false, message: 'Appointment not found or access denied' },
                { status: 404 }
            );
        }

        // Calculate end time if start time or duration is updated
        if (updateData.startTime || updateData.duration) {
            const startTime = updateData.startTime || existingAppointment.startTime;
            const duration = updateData.duration || existingAppointment.duration;
            const [hours, minutes] = startTime.split(':').map(Number);
            const startDate = new Date();
            startDate.setHours(hours, minutes, 0, 0);
            const endDate = new Date(startDate.getTime() + duration * 60000);
            updateData.endTime = endDate.toTimeString().slice(0, 5);
        }

        // Recalculate total amount if relevant fields are updated
        if (updateData.amount !== undefined || updateData.discount !== undefined || updateData.tax !== undefined) {
            const amount = updateData.amount !== undefined ? Number(updateData.amount) : existingAppointment.amount;
            const discount = updateData.discount !== undefined ? Number(updateData.discount) : existingAppointment.discount || 0;
            const tax = updateData.tax !== undefined ? Number(updateData.tax) : existingAppointment.tax || 0;
            updateData.totalAmount = Math.max(0, amount - discount + tax);
        }

        // Prepare the update object
        const updateObject = { ...updateData };

        // Remove fields that MongoDB manages automatically to prevent conflicts
        delete updateObject.updatedAt;
        delete updateObject.createdAt;
        delete updateObject.__v; // version key managed by Mongoose

        // If client is a string (name) and not a valid ObjectId, remove it to prevent cast error
        if (updateObject.client && !Types.ObjectId.isValid(updateObject.client)) {
            // If clientName is not provided, use the client string as clientName
            if (!updateObject.clientName) {
                updateObject.clientName = updateObject.client;
            }
            // Remove the client field to prevent cast error
            delete updateObject.client;
        }

        // If only clientName is provided, update just the name without changing the client reference
        if (updateObject.clientName && !updateObject.client) {
            // Keep the existing client reference and just update the clientName
            updateObject.clientName = updateObject.clientName;
        }

        // Keep finalAmount and amountRemaining in sync when totalAmount is updated
        if (updateObject.totalAmount !== undefined) {
            updateObject.finalAmount = updateObject.totalAmount;
            const currentPaid = Number(existingAppointment.amountPaid ?? existingAppointment.payment?.paid ?? 0);
            updateObject.amountRemaining = Math.max(0, Number(updateObject.totalAmount) - currentPaid);
        }

        if (updateObject.status === 'completed' || updateObject.status === 'completed without payment') {
            try {
                const { default: InvoiceModel } = await import('@repo/lib/models/Invoice/Invoice.model');
                const invoice = await InvoiceModel.createFromAppointment(appointmentId, vendorId);
                if (invoice) {
                    updateObject.invoiceNumber = invoice.invoiceNumber;

                }
            } catch (invoiceError) {
                console.error("Error in centralized invoice generation:", invoiceError);
            }

            // Check and credit referral bonus if user was referred (triggers on first completed appointment)

            // ROBUST USER ID RESOLUTION:
            // The `client` field can hold either a User ID (online bookings) or a Client ID (offline bookings).
            // Step 1: Try using the client field value directly as a User ID.
            // Step 2: If no referral found, look up Client model to get the linked userId.
            let targetUserId = null;
            const rawClientValue = existingAppointment.client?.toString();

            if (rawClientValue) {
                try {
                    // Step 1: Check if rawClientValue is a valid User ID directly
                    const UserModel = (await import('@repo/lib/models/user/User.model')).default;
                    const userDoc = await UserModel.findById(rawClientValue).select('_id').lean();
                    if (userDoc) {
                        targetUserId = rawClientValue;
                    }
                } catch (userErr) {
                    console.warn(`[CRM ID Route] client field not a direct User ID, trying Client model:`, userErr.message);
                }

                if (!targetUserId) {
                    try {
                        // Step 2: client field is a Client record ID — look up linked userId
                        const ClientModel = (await import('@repo/lib/models/Vendor/Client.model')).default;
                        const clientDoc = await ClientModel.findById(rawClientValue).select('userId').lean();
                        if (clientDoc && clientDoc.userId) {
                            targetUserId = clientDoc.userId.toString();
                        } else {
                        }
                    } catch (clientErr) {
                        console.error(`[CRM ID Route] Error fetching Client record:`, clientErr);
                    }
                }
            } else {
            }

            if (targetUserId) {
                try {
                    const referralResult = await checkAndCreditReferralBonus(targetUserId, 'appointment');

                    if (referralResult.success) {
                    } else {
                        console.warn(`[CRM ID Route] ⚠️ Referral bonus not credited: ${referralResult.message}`);
                    }
                } catch (referralError) {
                    // Don't fail the appointment update if referral crediting fails, just log the error
                    console.error('[CRM ID Route] ❌ ERROR crediting referral bonus:', referralError);
                }
            } else {
            }
        }

        // Capture clientEmail if provided
        if (updateData.clientEmail) {
            updateObject.clientEmail = updateData.clientEmail;
        }

        // Update the appointment
        // Use runValidators: false to prevent validation errors on partial updates
        // since we're only updating specific fields and not the entire document
        const updatedAppointment = await AppointmentModel.findByIdAndUpdate(
            appointmentId,
            {
                $set: updateObject,
                $currentDate: { updatedAt: true }
            },
            { new: true, runValidators: false }
        )
            .populate('client', 'fullName email phone')
            .populate('service', 'name duration price')
            .populate('staff', 'name email phone');

        if (!updatedAppointment) {
            throw new Error('Failed to update appointment');
        }

        // Send email notifications if status changed
        const statusChanged = updateObject.status && updateObject.status !== existingAppointment.status;
        if (statusChanged) {
            try {
                const vendor = await VendorModel.findById(vendorId).select('businessName address phone city state pincode');
                const businessName = vendor?.businessName || 'GlowVita Salon';
                const businessAddress = `${vendor?.address || ''}, ${vendor?.city || ''}, ${vendor?.state || ''}, ${vendor?.pincode || ''}`.trim().replace(/^,|,$/g, '');
                const businessPhone = vendor?.phone || '';

                let clientEmail = updatedAppointment.client?.email;
                let clientName = updatedAppointment.client?.fullName || updatedAppointment.clientName;
                let clientPhone = updatedAppointment.client?.phone;


                // Fallback for online bookings where client stores User ID
                // Use existingAppointment.client as it's the raw ID before population
                const rawClientId = existingAppointment.client;

                if (!clientEmail && rawClientId) {
                    try {
                        const user = await UserModel.findById(rawClientId).select('firstName lastName emailAddress email mobileNo');
                        if (user) {
                            clientEmail = user.emailAddress || user.email;
                            clientName = clientName || `${user.firstName} ${user.lastName}`;
                            clientPhone = user.mobileNo || user.phone;
                        }
                    } catch (userError) {
                        console.error('[Email Debug ID Route] Error fetching user data:', userError);
                    }
                }


                if (clientEmail) {
                    if (updateObject.status === 'confirmed') {
                        const emailHtml = getConfirmationTemplate({
                            clientName,
                            businessName,
                            serviceName: updatedAppointment.serviceName,
                            date: updatedAppointment.date,
                            startTime: updatedAppointment.startTime,
                            location: updatedAppointment.homeServiceLocation?.address || businessName
                        });

                        await sendEmail({
                            to: clientEmail,
                            subject: `Appointment Confirmed - ${businessName}`,
                            html: emailHtml
                        });
                    } else if (updateObject.status === 'completed' || updateObject.status === 'completed without payment') {
                        // Prepare Invoice HTML
                        let invoiceHtml;
                        let invoice;
                        try {

                            // Fetch formal invoice
                            const { default: InvoiceModel } = await import('@repo/lib/models/Invoice/Invoice.model');
                            invoice = await InvoiceModel.findOne({ appointmentId: updatedAppointment._id });

                            if (invoice) {
                                invoiceHtml = getInvoiceTemplate({
                                    clientName,
                                    clientPhone,
                                    businessName,
                                    businessAddress,
                                    businessPhone,
                                    date: new Date(invoice.createdAt).toLocaleDateString(),
                                    items: invoice.items,
                                    subtotal: invoice.subtotal,
                                    tax: invoice.taxAmount,
                                    taxRate: invoice.taxRate,
                                    platformFee: invoice.platformFee,
                                    discount: invoice.discountAmount,
                                    couponCode: updatedAppointment.payment?.offer?.code || "",
                                    totalAmount: invoice.totalAmount,
                                    paymentStatus: invoice.paymentStatus,
                                    invoiceNumber: invoice.invoiceNumber,
                                    paymentMethod: invoice.paymentMethod
                                });
                            } else {
                                // Fallback
                                invoiceHtml = getInvoiceTemplate({
                                    clientName,
                                    clientPhone,
                                    businessName,
                                    businessAddress,
                                    businessPhone,
                                    date: new Date(updatedAppointment.date).toLocaleDateString(),
                                    items: [{
                                        name: updatedAppointment.serviceName,
                                        price: updatedAppointment.amount,
                                        quantity: 1,
                                        totalPrice: updatedAppointment.amount
                                    }],
                                    subtotal: updatedAppointment.amount,
                                    tax: updatedAppointment.serviceTax || updatedAppointment.tax || 0,
                                    taxRate: 0,
                                    platformFee: updatedAppointment.platformFee || 0,
                                    discount: updatedAppointment.discountAmount || updatedAppointment.discount || 0,
                                    totalAmount: updatedAppointment.totalAmount,
                                    paymentStatus: updatedAppointment.paymentStatus,
                                    invoiceNumber: updatedAppointment.invoiceNumber || updatedAppointment._id.toString(),
                                    paymentMethod: updatedAppointment.paymentMethod
                                });
                            }
                        } catch (tplError) {
                            console.error('Error generating invoice template:', tplError);
                            invoiceHtml = null;
                        }

// Generate PDF Buffer
let pdfBuffer;

if (invoiceHtml) {
    let browser;

    try {
        const pdfPromise = (async () => {
            try {
                browser = await chromium.launch({
                    headless: true,
                    args: [
                        "--no-sandbox",
                        "--disable-setuid-sandbox"
                    ]
                });

                const page = await browser.newPage();

                await page.setContent(invoiceHtml, {
                    waitUntil: "networkidle"
                });

                return await page.pdf({
                    format: "A4",
                    printBackground: true
                });

            } catch (err) {
                console.error("Playwright PDF Error:", err);
                throw err;
            } finally {
                if (browser) {
                    await browser.close();
                }
            }
        })();

        const timeoutPromise = new Promise((_, reject) =>
            setTimeout(
                () => reject(new Error("PDF generation timed out (30s threshold)")),
                30000
            )
        );

        pdfBuffer = await Promise.race([pdfPromise, timeoutPromise]);

    } catch (pdfError) {
        console.error("⚠️ PDF Generation failed or timed out:", pdfError.message);
    }
} else {
    console.warn("Skipping PDF generation due to template error.");
}
                        // Send completion email with attachment
                        const completionHtml = getCompletionTemplate({
                            clientName,
                            businessName,
                            serviceName: updatedAppointment.serviceName,
                            appointmentId: updatedAppointment.invoiceNumber || updatedAppointment._id.toString(),
                            appointmentDbId: updatedAppointment._id.toString(),
                            appointmentDate: new Date(updatedAppointment.date || updatedAppointment.startTime || new Date()).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', weekday: 'short' }),
                            appointmentTime: updatedAppointment.startTime,
                            completedDate: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', weekday: 'short' }),
                            completedTime: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
                            orderTotal: invoice?.totalAmount || updatedAppointment.totalAmount,
                            location: updatedAppointment.homeServiceLocation?.address || businessName,
                            businessAddress,
                            businessPhone
                        });

                        await sendEmail({
                            to: clientEmail,
                            subject: `Appointment Completed - ${businessName}`,
                            html: completionHtml,
                            attachments: pdfBuffer ? [
                                {
                                    filename: `Invoice_${updatedAppointment.invoiceNumber || updatedAppointment._id}.pdf`,
                                    content: pdfBuffer,
                                    contentType: 'application/pdf'
                                }
                            ] : []
                        });
                    } else if (updateObject.status === 'cancelled') {
                        const emailHtml = getCancellationTemplate({
                            clientName,
                            businessName,
                            serviceName: updatedAppointment.serviceName,
                            date: updatedAppointment.date,
                            startTime: updatedAppointment.startTime,
                            cancellationReason: updatedAppointment.cancellationReason
                        });

                        await sendEmail({
                            to: clientEmail,
                            subject: `Appointment Cancelled - ${businessName}`,
                            html: emailHtml
                        });
                    }
                }
                
                // 2. Send Push Notification (INSTANT)
                if (rawClientId && rawClientId.toString().length === 24) {
                    await NotificationService.sendAppointmentAlert(rawClientId, 'client', updatedAppointment, updateObject.status);
                }

                // Notify Vendor as well
                if (vendorId) {
                    await NotificationService.sendAppointmentAlert(vendorId, 'vendor', updatedAppointment, updateObject.status);
                }
                
                // 3. Send SMS (CRITICAL STATUSES)
                if (clientPhone) {
                    const smsStatusMap = ['confirmed', 'cancelled', 'scheduled'];
                    if (smsStatusMap.includes(updateObject.status)) {
                        await SmsService.sendAppointmentSms(clientPhone, updatedAppointment, updateObject.status);
                    }
                }
                
            } catch (emailError) {
                console.error('Error sending appointment status email or notification:', emailError);
                // We don't want to fail the whole request if email fails
            }
        }

        return NextResponse.json({
            success: true,
            data: updatedAppointment,
            message: 'Appointment updated successfully'
        });

    } catch (error) {
        console.error('Error updating appointment:', error);
        return NextResponse.json(
            {
                success: false,
                message: 'Failed to update appointment',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined
            },
            { status: 500 }
        );
    }
});

export const DELETE = authMiddlewareCrm(async (req, { params }) => {
    try {
        const vendorId = req.user.userId || req.user._id;
        const { id: appointmentId } = params;


        if (!appointmentId) {
            console.error('No appointment ID found for deletion');
            return NextResponse.json(
                {
                    message: "Appointment ID is required for deletion",
                    receivedParams: params
                },
                { status: 400 }
            );
        }

        const deletedAppointment = await AppointmentModel.findOneAndDelete({
            _id: appointmentId,
            vendorId: vendorId
        });

        if (!deletedAppointment) {
            return NextResponse.json(
                { message: "Appointment not found or access denied" },
                { status: 404 }
            );
        }

        return NextResponse.json(
            {
                message: "Appointment deleted successfully",
                appointment: deletedAppointment
            },
            { status: 200 }
        );
    } catch (error) {
        console.error('Error deleting appointment:', error);
        return NextResponse.json(
            { message: "Error deleting appointment", error: error.message },
            { status: 500 }
        );
    }
}, ['vendor']);
