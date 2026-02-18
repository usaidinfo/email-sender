import { NextRequest, NextResponse } from 'next/server';
import { sendEmail } from '@/lib/mailer';
import path from 'path';
import fs from 'fs';

// Email templates
const templates = {
  'React Developer': {
    subject: 'Application for React Developer',
    body: `Name: Usaid
Experience: 3 years
Skills: React Native, React.js, Next.js, TypeScript, Redux, Context API, Zustand, Tailwind CSS, ShadCN, Material UI, REST APIs, Git, Expo, Websocket, Vite, Turbopack, JWT, Axios, React Query, Vercel, Netlify, socket io, postman
Email: m.41usaid@gmail.com
Phone: +91 8103641119
Portfolio: https://usaid-mustafa.vercel.app
LinkedIn: https://in.linkedin.com/in/usaid-mustafa-749393315
Notice Period: 0 days (Immediate Joiner)
Preferred Location: Remote / Hybrid / Open to relocation
Resume: Attached with this message`,
  },
  'React Native Developer': {
    subject: 'Application for React Native Developer',
    body: `Name: Usaid
Experience: 3 years
Skills: React Native, React.js, Next.js, TypeScript, Redux, Context API, Zustand, Tailwind CSS, Nativewind, Nativebase, Gluestack, REST APIs, GraphQL, Git, Expo, JWT, Axios, Firebase, Xcode, Android Studio, EAS, React Navigation, Figma
Email: m.41usaid@gmail.com
Phone: +91 8103641119
Portfolio: https://usaid-mustafa.vercel.app
LinkedIn: https://in.linkedin.com/in/usaid-mustafa-749393315
Notice Period: 0 days (Immediate Joiner)
Resume: Attached with this email`,
  },
};

// Email validation
const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { emails, jobType } = body;

    // Validate input
    if (!emails || !Array.isArray(emails) || emails.length === 0) {
      return NextResponse.json(
        { success: false, error: 'At least one email address is required' },
        { status: 400 }
      );
    }

    if (!jobType) {
      return NextResponse.json(
        { success: false, error: 'Job type is required' },
        { status: 400 }
      );
    }

    // Validate all emails
    const invalidEmails = emails.filter((email: string) => !isValidEmail(email));
    if (invalidEmails.length > 0) {
      return NextResponse.json(
        { success: false, error: `Invalid email address(es): ${invalidEmails.join(', ')}` },
        { status: 400 }
      );
    }

    if (!templates[jobType as keyof typeof templates]) {
      return NextResponse.json(
        { success: false, error: 'Invalid job type' },
        { status: 400 }
      );
    }

    // Get template
    const template = templates[jobType as keyof typeof templates];

    // Convert plain text to HTML (preserve line breaks)
    const htmlBody = template.body.replace(/\n/g, '<br>');

    // Get CV file path
    const cvPath = path.join(process.cwd(), 'public', 'Usaid-CV.pdf');

    // Check if CV file exists
    if (!fs.existsSync(cvPath)) {
      return NextResponse.json(
        { success: false, error: 'CV file not found. Please ensure Usaid-CV.pdf is in the public folder.' },
        { status: 500 }
      );
    }

    // Read CV file once (reuse for all emails)
    const cvBuffer = fs.readFileSync(cvPath);

    // Send emails separately to each recipient
    const results = [];
    
    for (const email of emails) {
      try {
        const result = await sendEmail(
          email,
          template.subject,
          htmlBody,
          [
            {
              filename: 'Usaid-CV.pdf',
              content: cvBuffer,
            },
          ]
        );

        results.push({
          email,
          success: true,
          message: 'Email sent successfully',
          messageId: result.messageId,
        });
      } catch (error: any) {
        results.push({
          email,
          success: false,
          message: error.message || 'Failed to send email',
        });
      }
    }

    // Check if all emails were sent successfully
    const allSuccess = results.every(r => r.success);
    const successCount = results.filter(r => r.success).length;

    return NextResponse.json({
      success: allSuccess,
      message: `${successCount} of ${emails.length} email(s) sent successfully`,
      results,
    });
  } catch (error: any) {
    console.error('API Error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to send emails',
      },
      { status: 500 }
    );
  }
}

