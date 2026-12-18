"use strict";

/* LeadFlow CRM — fictional sample leads.
   Dates are stored as day offsets from "today" so the demo always
   opens with a realistic mix of overdue, due-today and upcoming
   follow-ups, whenever it is viewed. All businesses are invented. */

const LEADFLOW_STAGES = ["New", "Contacted", "Replied", "Meeting", "Won", "Lost"];
const LEADFLOW_BOARD_STAGES = ["New", "Contacted", "Replied", "Meeting", "Won"];
const LEADFLOW_STAGE_PROBABILITY = {
  New: 0.1,
  Contacted: 0.25,
  Replied: 0.45,
  Meeting: 0.65,
  Won: 1,
  Lost: 0
};
const LEADFLOW_NICHES = [
  "Cleaning", "Plumbing", "Dental", "Restaurant", "Salon & Beauty",
  "Real Estate", "Roofing", "Fitness", "Legal", "E-commerce"
];
const LEADFLOW_SOURCES = [
  "Website", "Referral", "Instagram", "Google Maps", "LinkedIn", "Walk-in"
];

/* [name, contact, niche, city, source, stage, value $, pain 1-10,
    urgency 1-10, budgetFit 1-10, followUpOffsetDays, createdOffsetDays,
    need, note] */
const LEADFLOW_SEED_ROWS = [
  ["BrightNest Cleaning Co.", "Maya Hart", "Cleaning", "Austin, TX", "Google Maps", "Replied", 899, 9, 8, 8, 0, -12, "Online booking with instant quotes", "Replied asking how booking deposits would work."],
  ["FlowFix Plumbing", "Daniel Reed", "Plumbing", "Leeds, UK", "Website", "Meeting", 1499, 8, 9, 9, 1, -18, "Emergency call-out page + quote form", "Meeting booked to walk through the new homepage."],
  ["Pearl Dental Studio", "Dr. Sofia Lane", "Dental", "Toronto, CA", "Referral", "Contacted", 2499, 7, 6, 10, -1, -9, "Patient booking and treatment pages", "Referred by an existing client; sent portfolio links."],
  ["Ember & Oak Kitchen", "Leo Marchetti", "Restaurant", "Chicago, IL", "Instagram", "New", 1199, 8, 7, 7, 0, -2, "Menu, table booking and gift cards", "Busy Instagram, but no booking link anywhere."],
  ["Velvet Chair Salon", "Amara Cole", "Salon & Beauty", "Manchester, UK", "Instagram", "Replied", 799, 9, 8, 6, 2, -14, "Stylist profiles with online booking", "Asked for examples in the beauty niche."],
  ["Keystone Homes Realty", "Rachel Kim", "Real Estate", "Atlanta, GA", "LinkedIn", "Contacted", 1999, 8, 7, 9, -2, -11, "Listing search with lead capture", "Runs ads to a page with no search filters."],
  ["Summit Roofing Group", "Mark Doyle", "Roofing", "Denver, CO", "Google Maps", "New", 1299, 10, 9, 8, 0, -1, "Storm-damage landing page", "Website is not mobile friendly at all."],
  ["Pulse Fitness Club", "Nina Petrova", "Fitness", "Sydney, AU", "Website", "Meeting", 1699, 7, 8, 8, 3, -21, "Class timetable + trial pass funnel", "Wants the trial pass form before January rush."],
  ["Harbour Legal Partners", "James Whitfield", "Legal", "Bristol, UK", "Referral", "Contacted", 2999, 6, 5, 10, 4, -16, "Trust-led site with consultation booking", "Slow to reply; partner approval needed."],
  ["Little Fern Boutique", "Grace Liu", "E-commerce", "Portland, OR", "Instagram", "Won", 1499, 8, 8, 7, 7, -30, "Online shop with local pickup", "Deposit paid; kickoff call done."],
  ["SparklePro Cleaners", "Tom Becker", "Cleaning", "Phoenix, AZ", "Google Maps", "New", 899, 9, 6, 6, 1, -3, "Recurring-plan quote calculator", "Great reviews, no prices shown anywhere."],
  ["AquaLine Bathrooms", "Priya Shah", "Plumbing", "London, UK", "Website", "Lost", 1799, 7, 4, 5, -6, -25, "Portfolio gallery with enquiry form", "Chose a family member to build it instead."],
  ["SmileCraft Orthodontics", "Dr. Ben Osei", "Dental", "Houston, TX", "LinkedIn", "Replied", 2799, 8, 7, 9, 0, -8, "Before/after gallery + finance calculator", "Asked about monthly care plan pricing."],
  ["Nonna's Table", "Elena Rossi", "Restaurant", "Melbourne, AU", "Walk-in", "Contacted", 999, 6, 6, 6, -3, -10, "Menu and private-events page", "Owner prefers WhatsApp for bookings."],
  ["Glow Theory Aesthetics", "Chloe Bennett", "Salon & Beauty", "Miami, FL", "Instagram", "New", 1099, 9, 9, 7, 1, -2, "Treatment booking with deposits", "Fully booked by DM; losing enquiries."],
  ["BlueDoor Property Co.", "Sam Whitaker", "Real Estate", "Nashville, TN", "Referral", "Won", 2199, 8, 7, 9, 10, -34, "Buyer-agent lead pages", "Launched; monthly care plan active."],
  ["IronPeak Roofing", "Luke Sanders", "Roofing", "Calgary, CA", "Google Maps", "Contacted", 1399, 9, 8, 7, -1, -7, "Instant roof-quote estimator", "Sent the estimator demo link."],
  ["CoreForm Pilates", "Aisha Rahman", "Fitness", "Dublin, IE", "Website", "Replied", 1299, 7, 9, 8, 2, -6, "Class packs and intro-offer funnel", "Opening a second studio next quarter."]
];
