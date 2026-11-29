import type { APIRoute } from 'astro';
import { Resend } from 'resend';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const apiKey = import.meta.env.RESEND_API_KEY;

  if (!apiKey) {
    console.error('RESEND_API_KEY is not set in environment variables');
    return new Response(
      JSON.stringify({ error: 'Email service is not configured. Please contact us directly.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const resend = new Resend(apiKey);

  try {
    const formData = await request.formData();

    // Honeypot field: bots may fill this, real visitors should not.
    const website = String(formData.get('website') ?? '');
    if (website) {
      return new Response(
        JSON.stringify({ success: true }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const name = String(formData.get('name') ?? '').trim();
    const email = String(formData.get('email') ?? '').trim();
    const phone = String(formData.get('phone') ?? '').trim();
    const service = String(formData.get('service') ?? '').trim();
    const message = String(formData.get('message') ?? '').trim();

    if (!name || !email || !message) {
      return new Response(
        JSON.stringify({ error: 'Please fill in your name, email, and message.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    if (
      name.length > 120 ||
      email.length > 254 ||
      phone.length > 40 ||
      message.length > 5000
    ) {
      return new Response(
        JSON.stringify({ error: 'One or more fields are too long.' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { error } = await resend.emails.send({
      from: import.meta.env.CONTACT_FROM,
      to: [import.meta.env.CONTACT_TO],
      replyTo: email,
      subject: `Website enquiry: ${service || 'General'} — ${name}`,
      text: `
New enquiry from RAU Global website

Name: ${name}
Email: ${email}
Phone: ${phone || 'Not provided'}
Service: ${service || 'Not selected'}

Message:
${message}
      `,
    });

    if (error) {
      console.error('Resend error:', error);
      return new Response(
        JSON.stringify({ error: 'Could not send your message. Please try again.' }),
        { status: 500, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ success: true }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Contact form error:', error);
    return new Response(
      JSON.stringify({ error: 'Something went wrong. Please try again.' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
