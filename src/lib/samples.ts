// Sample requests for the "Try a sample" buttons and for our tests.
// These are written by our team as examples. They are NOT real client data.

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
];
