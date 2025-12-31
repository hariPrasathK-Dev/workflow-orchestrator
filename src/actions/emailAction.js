const nodemailer = require("nodemailer");

/**
 * 📚 LEARNING: Email Action Handler
 * 
 * This action sends emails using Nodemailer.
 * 
 * How it works:
 * 1. Creates a transporter (email service connection)
 * 2. Sends email with provided config
 * 3. Returns result
 * 
 * Config structure:
 * {
 *   to: "recipient@example.com",
 *   subject: "Email subject",
 *   body: "Email body text"
 * }
 * 
 * For production, you'd use:
 * - Gmail with App Password
 * - SendGrid API
 * - AWS SES
 * - Mailgun
 * 
 * For development/testing:
 * - Ethereal Email (fake SMTP for testing)
 */

class EmailAction {
    static async execute(config, inputData) {
        try {
            console.log(`📧 Sending email to: ${config.to}`);

            // Create transporter
            // For development, we'll use Ethereal (fake SMTP for testing)
            // In production, replace with real SMTP credentials from .env
            const transporter = nodemailer.createTransporter({
                host: process.env.SMTP_HOST || "smtp.ethereal.email",
                port: process.env.SMTP_PORT || 587,
                secure: false,
                auth: {
                    user: process.env.SMTP_USER || "ethereal.user@ethereal.email",
                    pass: process.env.SMTP_PASS || "ethereal.password",
                },
            });

            // Send email
            const info = await transporter.sendMail({
                from: process.env.SMTP_USER || '"Workflow Orchestrator" <noreply@example.com>',
                to: config.to,
                subject: config.subject || "Notification from Workflow",
                text: config.body || "",
                html: config.html || config.body || "",
            });

            console.log(`✅ Email sent: ${info.messageId}`);

            // For Ethereal, log preview URL
            if (process.env.SMTP_HOST === "smtp.ethereal.email" || !process.env.SMTP_HOST) {
                console.log(`🔗 Preview URL: ${nodemailer.getTestMessageUrl(info)}`);
            }

            return {
                success: true,
                messageId: info.messageId,
                previewUrl: nodemailer.getTestMessageUrl(info),
            };
        } catch (error) {
            console.error(`❌ Email sending failed: ${error.message}`);
            throw new Error(`Email action failed: ${error.message}`);
        }
    }
}

module.exports = EmailAction;
