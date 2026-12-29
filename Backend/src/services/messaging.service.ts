import nodemailer from 'nodemailer';
import { getEnv } from '../config/env.js';
import { Notification } from '../models/index.js';
import { generateCode } from '../utils/codeGenerator.js';
import { logger } from '../config/logger.js';

export interface DispatchMessageInput {
  channel: 'in_app' | 'email' | 'sms' | 'whatsapp';
  recipientUserId?: string;
  recipientEmail?: string;
  recipientPhone?: string;
  title: string;
  message: string;
  templateKey?: string;
  module?: string;
  relatedRecordId?: string;
  sentBy?: string;
}

export async function dispatchNotificationMessage(input: DispatchMessageInput) {
  const env = getEnv();
  let deliveryStatus: 'queued' | 'sent' | 'delivered' | 'failed' = 'sent';
  let providerResponseId: string | undefined;
  let failureReason: string | undefined;

  if (input.channel === 'email') {
    if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS || !env.SMTP_FROM) {
      deliveryStatus = 'failed';
      failureReason = 'SMTP provider credentials are not configured in server environment (.env)';
    } else if (!input.recipientEmail) {
      deliveryStatus = 'failed';
      failureReason = 'Recipient email address is required';
    } else {
      try {
        const transporter = nodemailer.createTransport({
          host: env.SMTP_HOST,
          port: env.SMTP_PORT,
          secure: env.SMTP_SECURE,
          auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
        });
        const info = await transporter.sendMail({
          from: env.SMTP_FROM,
          to: input.recipientEmail,
          subject: input.title,
          text: input.message,
        });
        providerResponseId = info.messageId;
        deliveryStatus = 'sent';
      } catch (err) {
        deliveryStatus = 'failed';
        failureReason = err instanceof Error ? err.message : 'SMTP delivery failed';
      }
    }
  } else if (input.channel === 'sms') {
    if (!env.SMS_API_URL || !env.SMS_API_KEY) {
      deliveryStatus = 'failed';
      failureReason = 'SMS provider credentials are not configured in server environment (.env)';
    } else if (!input.recipientPhone) {
      deliveryStatus = 'failed';
      failureReason = 'Recipient phone number is required';
    } else {
      try {
        const resp = await fetch(env.SMS_API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${env.SMS_API_KEY}`,
          },
          body: JSON.stringify({
            senderId: env.SMS_SENDER_ID,
            to: input.recipientPhone,
            message: input.message,
          }),
        });
        if (!resp.ok) {
          deliveryStatus = 'failed';
          failureReason = `SMS gateway HTTP ${resp.status}`;
        } else {
          const data = (await resp.json().catch(() => ({}))) as { id?: string; messageId?: string };
          providerResponseId = data.messageId || data.id;
          deliveryStatus = 'sent';
        }
      } catch (err) {
        deliveryStatus = 'failed';
        failureReason = err instanceof Error ? err.message : 'SMS delivery failed';
      }
    }
  } else if (input.channel === 'whatsapp') {
    if (!env.WHATSAPP_API_URL || !env.WHATSAPP_ACCESS_TOKEN || !env.WHATSAPP_PHONE_NUMBER_ID) {
      deliveryStatus = 'failed';
      failureReason = 'WhatsApp provider credentials are not configured in server environment (.env)';
    } else if (!input.recipientPhone) {
      deliveryStatus = 'failed';
      failureReason = 'Recipient phone number is required';
    } else {
      try {
        const resp = await fetch(
          `${env.WHATSAPP_API_URL.replace(/\/$/, '')}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: input.recipientPhone,
              type: 'text',
              text: { body: input.message },
            }),
          }
        );
        if (!resp.ok) {
          deliveryStatus = 'failed';
          failureReason = `WhatsApp gateway HTTP ${resp.status}`;
        } else {
          const data = (await resp.json().catch(() => ({}))) as { messages?: { id?: string }[] };
          providerResponseId = data.messages?.[0]?.id;
          deliveryStatus = 'sent';
        }
      } catch (err) {
        deliveryStatus = 'failed';
        failureReason = err instanceof Error ? err.message : 'WhatsApp delivery failed';
      }
    }
  }

  if (deliveryStatus === 'failed') {
    logger.warn('Notification provider dispatch failed or unconfigured', {
      channel: input.channel,
      failureReason,
    });
  }

  return Notification.create({
    notificationCode: generateCode('NTF'),
    recipientUserId: input.recipientUserId,
    recipientEmail: input.recipientEmail,
    recipientPhone: input.recipientPhone,
    channel: input.channel,
    templateKey: input.templateKey,
    title: input.title,
    message: input.message,
    module: input.module,
    relatedRecordId: input.relatedRecordId,
    deliveryStatus,
    providerResponseId,
    failureReason,
    isRead: false,
    sentBy: input.sentBy,
  });
}
