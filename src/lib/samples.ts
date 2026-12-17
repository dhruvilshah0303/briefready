// Sample requests for the "Try a sample" buttons and for our tests.
// These are written by our team as examples. They are NOT real client data: names, the phone number
// (the common Indian example number) and the example.com email are made up.

export interface Sample {
  id: string;
  name: string;
  text: string;
}

export const SAMPLES: Sample[] = [
  {
    id: "brief",
    name: "The one-liner",
    text: "Build a modern website quickly.",
  },
  {
    id: "bakery",
    name: "Bakery website",
    text:
      "Hi, we run a small bakery in Pune. We need a modern website quickly, ideally before our New Year sale. " +
      "It should show our menu and let customers order custom cakes online. Keep it simple. " +
      "My nephew will send the photos. We also want it on Instagram somehow. Budget is tight.",
  },
  {
    id: "coaching",
    name: "Coaching class (Hinglish)",
    text:
      "Hello sir, hamare coaching classes ke liye ek simple sa website chahiye, jaldi. " +
      "Students ko batches aur fees dikhni chahiye and parents enquiry form bhar sake. " +
      "Thoda attractive hona chahiye. Budget kam hai, around ₹8,000.",
  },
  {
    id: "clinic",
    name: "Clinic (fairly clear)",
    text:
      "We are a dental clinic in Vadodara. We need a 4 page website: Home, Services, About and Contact. " +
      "Patients should be able to book appointments online. We will provide all text and photos. " +
      "Budget is ₹25,000 and we need it live by 15 January. Dr. Mehta will approve the final design.",
  },
  {
    id: "store",
    name: "Saree store (with contact details)",
    text:
      "Hello, I am Meera Joshi. I want an online store to sell my handloom sarees, around 80 products. " +
      "Customers should pay with UPI and we ship all over India. Make it look premium. Budget 40k, launch by 26 January. " +
      "Call me on 98765 43210 or email meera.handlooms@example.com.",
  },
  {
    id: "gym",
    name: "Gym app",
    text:
      "We need an Android and iOS app for our gym members in Ahmedabad. Members should log in with OTP, book classes and get reminders. " +
      "Something simple like other fitness apps. Budget is flexible.",
  },
];

/** Sample client replies, so the reply step can be tried without a real client. Written by our team. */
export const SAMPLE_REPLIES: Array<{ name: string; text: string }> = [
  { name: "Answers the questions", text: "We want it live by 28 December. Budget is around ₹15,000. Pages: Home, Menu and Contact. We will send all the photos." },
  { name: "Changes the deadline", text: "Sorry, we need to postpone. Can we make it 15 February instead?" },
  { name: "Gives a different budget", text: "Budget is ₹25,000." },
];
