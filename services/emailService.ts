// src/services/emailService.ts
import nodemailer from 'nodemailer';
import { getTemplate } from '../utils/emailTemplates';
import i18n from 'i18n';

interface EmailOptions {
    firstName?: string;
    confirmationLink?: string;
}

export const sendEmail = async (
    to: string,
    subject: string,
    template: string,
    variables: Record<string, string> = {}
) => {
    try {
        const transporter = nodemailer.createTransport({
            host: process.env.EMAIL_HOST,
            port: parseInt(process.env.EMAIL_PORT || '587'),
            secure: process.env.EMAIL_SECURE === 'true',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASSWORD,
            },
        });

        const html = Object.entries(variables).reduce((acc, [key, value]) => {
            return acc.replace(new RegExp(`{{${key}}}`, 'g'), value);
        }, template);

        await transporter.sendMail({
            from: `"${process.env.EMAIL_FROM_NAME}" <${process.env.EMAIL_FROM_ADDRESS}>`,
            to,
            subject,
            html,
        });

        console.log(`Verification email sent to ${to}`);
    } catch (error) {
        console.error('Error sending verification email:', error);
        throw new Error('Failed to send verification email');
    }
};