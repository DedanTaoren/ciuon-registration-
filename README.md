# Confucius Connect

Build a web-based event registration and check-in system for the Confucius Institute at the University of Nairobi. The Confucius Institute logo should appear only on the main homepage as part of the header branding and as a subtle watermark on the PDF digital ticket. The University of Nairobi logo does not need to be included anywhere. The system should allow visitors to browse upcoming events on a clean public homepage, view event details including date, venue, description, and available registration packages, then register by filling out a form with title, first name, last name, email, phone number, institution, and area of specialization. During registration they select a category like Student or Non-Student and attendance mode like Onsite or Online. Upon submission the system auto-generates a unique registration ID and QR code, creates a PDF digital ticket with the Confucius Institute logo as a watermark, and emails it to the attendee immediately. On event day staff access a mobile-friendly web-based scanner dashboard where they scan attendee QR codes using the device camera to instantly verify registration and mark them as checked in with timestamp. The same QR code also serves as a multi-use voucher where staff can redeem on-site perks like Day 1 Lunch, Day 2 Lunch, and Gift Bag by tapping redeem buttons, with the system preventing double-claiming by marking each perk as redeemed in real time. For attendees with phone or internet issues staff can manually search by name or registration ID and mark them as checked in with a reason note. The admin dashboard allows creating and managing events with custom ticket packages and assigned perks, viewing and searching all registered attendees per event, manually marking attendance, resetting perk redemptions, resending ticket emails, and exporting attendee lists and check-in logs to CSV or Excel. It also includes a real-time analytics dashboard showing total registrations versus check-ins, category breakdowns, attendance mode splits, and perk redemption statistics. A public contact form allows visitors to send inquiries which admins can view and manage from the dashboard. Staff user management with role-based access control for Super Admin, Event Manager, and Check-in Staff roles is included. The color scheme uses Chinese Red as primary with clean white backgrounds and professional typography suitable for an academic cultural institution.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8ed2298b-3c1a-42ff-95f5-6c607e6ccd3d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
