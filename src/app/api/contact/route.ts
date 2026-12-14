import { db } from '@/lib/db';
import { NextRequest, NextResponse } from 'next/server';
import { sanitizeInput } from '@/lib/security';

// POST /api/contact - Submit contact form
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, phone, subject, message } = body;
    
    // Sanitize all user inputs (coerce types first, cap lengths)
    const asText = (v: unknown) => (typeof v === 'string' ? v : '');
    const sanitizedName = sanitizeInput(asText(name)).slice(0, 100);
    const sanitizedEmail = sanitizeInput(asText(email)).slice(0, 254);
    const sanitizedPhone = sanitizeInput(asText(phone)).slice(0, 20);
    const sanitizedSubject = sanitizeInput(asText(subject)).slice(0, 200);
    const sanitizedMessage = sanitizeInput(asText(message)).slice(0, 5000);
    
    if (!sanitizedName || !sanitizedEmail || !sanitizedMessage
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(sanitizedEmail)) {
      return NextResponse.json(
        { error: 'Name, email, and message are required' },
        { status: 400 }
      );
    }
    
    const contactMessage = await db.contactMessage.create({
      data: {
        name: sanitizedName,
        email: sanitizedEmail,
        phone: sanitizedPhone || null,
        subject: sanitizedSubject || null,
        message: sanitizedMessage,
      },
    });
    
    // Create notification for new contact message
    await db.notification.create({
      data: {
        type: 'new_contact',
        title: 'رسالة تواصل جديدة',
        message: `${sanitizedName} أرسل رسالة: ${sanitizedSubject || sanitizedMessage.substring(0, 50)}...`,
        data: JSON.stringify({ contactId: contactMessage.id, name: sanitizedName, email: sanitizedEmail }),
        link: `/?view=admin&section=contact`,
      },
    });
    
    return NextResponse.json({
      success: true,
      message: 'Thank you for contacting us. We will get back to you soon.',
      id: contactMessage.id,
    });
  } catch (error) {
    console.error('Error submitting contact form:', error);
    return NextResponse.json(
      { error: 'Failed to submit contact form' },
      { status: 500 }
    );
  }
}
