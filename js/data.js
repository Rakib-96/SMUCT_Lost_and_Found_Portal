// Sample campus data for SMUCT Lost & Found

const DEFAULT_USER = {
  id: "202451635",
  name: "Sarah",
  email: "sarah.202451635@smuct.ac.bd",
  department: "Computer Science & Engineering",
  role: "Student",
  avatar: "assets/images/avatar-sarah.jpg"
};

const INITIAL_ITEMS = [
  {
    id: "8840",
    title: "MacBook Air M2",
    subtitle: "Silver 13-inch with CSE club sticker",
    status: "lost",
    category: "Electronics",
    tag: "Tech",
    location: "Library 9th Floor",
    locationGroup: "Library",
    dateText: "Today, 10:30 AM",
    timeBucket: "24h",
    createdAt: 1733481000000,
    image: "assets/images/macbook-air.jpg",
    description: "Left near the silent study desks on Library 9th Floor inside a charcoal sleeve.",
    loggedBy: "Sarah (Student)",
    heldAt: "Owner Contact Pending",
    verificationLevel: "Level 2",
    ownerId: "202451635"
  },
  {
    id: "8841",
    title: "Hydro Flask 32oz",
    subtitle: "Insulated bottle with campus stickers",
    status: "found",
    category: "Accessories",
    tag: "Personal",
    location: "Cafeteria Lounge",
    locationGroup: "Cafeteria",
    dateText: "Yesterday",
    timeBucket: "24h",
    createdAt: 1733420000000,
    image: "assets/images/hydro-flask.jpg",
    description: "Found on the corner table near the coffee counter in Cafeteria Lounge.",
    loggedBy: "Campus Safety",
    heldAt: "Student Affairs",
    verificationLevel: "Level 1",
    ownerId: "staff-01"
  },
  {
    id: "8843",
    title: "Student ID Card",
    subtitle: "SMUCT Undergraduate ID with blue lanyard",
    status: "found",
    category: "Cards & IDs",
    tag: "Cards",
    location: "Building B - Hall",
    locationGroup: "Faculty Hall",
    dateText: "May 12",
    timeBucket: "7d",
    createdAt: 1733180000000,
    image: "assets/images/student-id.jpg",
    description: "Picked up outside Lecture Room B-204 attached to a blue campus lanyard.",
    loggedBy: "Campus Safety",
    heldAt: "Building B Desk",
    verificationLevel: "Level 2",
    ownerId: "staff-02"
  },
  {
    id: "8842",
    title: "AirPods Pro (2nd Gen)",
    subtitle: "MagSafe Charging Case included",
    status: "found",
    category: "Electronics",
    tag: "Audio",
    location: "Building A - Room 204",
    locationGroup: "Faculty Hall",
    dateText: "2h ago",
    timeBucket: "24h",
    createdAt: 1733495000000,
    image: "assets/images/airpods-pro.jpg",
    description: "Found near the front row auditorium bench with a protective charging case.",
    loggedBy: "Campus Safety",
    heldAt: "Student Affairs",
    verificationLevel: "Level 2",
    ownerId: "staff-01"
  },
  {
    id: "8844",
    title: "AirPods Pro 2",
    subtitle: "White charging case",
    status: "lost",
    category: "Electronics",
    tag: "Audio",
    location: "Auditorium",
    locationGroup: "Faculty Hall",
    dateText: "May 11",
    timeBucket: "7d",
    createdAt: 1733090000000,
    image: "assets/images/airpods-pro.jpg",
    description: "Dropped near Row D in the main Auditorium after the design seminar.",
    loggedBy: "Sarah (Student)",
    heldAt: "Owner Contact Pending",
    verificationLevel: "Level 2",
    ownerId: "202451635"
  },
  {
    id: "8845",
    title: "Lab & Locker Keychain",
    subtitle: "Two silver keys on metal ring",
    status: "found",
    category: "Keys",
    tag: "Keys",
    location: "Central Library",
    locationGroup: "Library",
    dateText: "3 days ago",
    timeBucket: "7d",
    createdAt: 1733260000000,
    image: "assets/images/campus-keys.jpg",
    description: "Turned in at the Central Library circulation desk.",
    loggedBy: "Library Desk",
    heldAt: "Central Library",
    verificationLevel: "Level 1",
    ownerId: "staff-03"
  },
  {
    id: "8846",
    title: "Black Campus Backpack",
    subtitle: "Contains sketchpad and USB-C hub",
    status: "lost",
    category: "Bags",
    tag: "Bags",
    location: "Sports Field",
    locationGroup: "Sports Field",
    dateText: "May 08",
    timeBucket: "30d",
    createdAt: 1732750000000,
    image: "assets/images/leather-backpack.jpg",
    description: "Left on the bleachers beside the north side of the Sports Field.",
    loggedBy: "Sarah (Student)",
    heldAt: "Owner Contact Pending",
    verificationLevel: "Level 2",
    ownerId: "202451635"
  },
  {
    id: "8847",
    title: "Casio fx-991EX Calculator",
    subtitle: "Black scientific calculator with initials",
    status: "found",
    category: "Electronics",
    tag: "Tech",
    location: "Faculty Hall",
    locationGroup: "Faculty Hall",
    dateText: "May 05",
    timeBucket: "30d",
    createdAt: 1732500000000,
    image: "assets/images/calculator.jpg",
    description: "Found on desk #12 after the CSE midterm exam.",
    loggedBy: "Exam Proctor",
    heldAt: "Student Affairs",
    verificationLevel: "Level 1",
    ownerId: "staff-02"
  }
];

const INITIAL_CLAIMS = [
  {
    id: "CLM-309",
    itemId: "8841",
    itemTitle: "Hydro Flask 32oz",
    itemImage: "assets/images/hydro-flask.jpg",
    claimantName: "Sarah",
    claimantId: "202451635",
    description: "Has a robotics club sticker on the bottom and a minor scratch near the lid.",
    status: "Pending",
    submittedAt: "Today, 11:20 AM",
    adminNote: "Awaiting verification at Student Affairs."
  },
  {
    id: "CLM-298",
    itemId: "8845",
    itemTitle: "Lab & Locker Keychain",
    itemImage: "assets/images/campus-keys.jpg",
    claimantName: "Sarah",
    claimantId: "202451635",
    description: "Locker #14 key with dark fob.",
    status: "Approved",
    submittedAt: "May 10",
    adminNote: "Ready for pickup at Central Library Desk with Student ID."
  },
  {
    id: "CLM-281",
    itemId: "8847",
    itemTitle: "Casio fx-991EX Calculator",
    itemImage: "assets/images/calculator.jpg",
    claimantName: "Sarah",
    claimantId: "202451635",
    description: "Believed to be mine from CSE room.",
    status: "Rejected",
    submittedAt: "May 06",
    adminNote: "Engraved initials did not match student ID."
  }
];

const INITIAL_ADMIN_CLAIMS = [
  {
    id: "CLM-312",
    itemId: "8842",
    itemTitle: "AirPods Pro Gen 2",
    itemImage: "assets/images/airpods-pro.jpg",
    claimant: "Tanvir Ahmed (CSE)",
    location: "Dept. Library, Table 14",
    timeAgo: "12m ago",
    description: "White case; Bluetooth device name is 'Tanvir AirPods'.",
    evidenceImage: "assets/images/airpods-pro.jpg",
    status: "Pending"
  },
  {
    id: "CLM-311",
    itemId: "8843",
    itemTitle: "Student ID Card (BBA)",
    itemImage: "assets/images/student-id.jpg",
    claimant: "Nafisa Karim (BBA)",
    location: "Cafeteria Counter 8",
    timeAgo: "34m ago",
    description: "Student ID #221041189 in blue lanyard.",
    evidenceImage: "assets/images/student-id.jpg",
    status: "Pending"
  }
];

const INITIAL_FLAGGED = [
  {
    id: "FLG-101",
    title: "Suspected Duplicate Listing",
    meta: "Post #8412 • By Fahim S. • 2 hrs ago",
    reason: "Two identical reports submitted for a black wallet near Cafeteria within 15 minutes.",
    actionTarget: "Post #8412",
    resolved: false
  },
  {
    id: "FLG-102",
    title: "Unclear Claim Proof Image",
    meta: "Claim #310 • By Sadia A. • Today",
    reason: "Uploaded receipt screenshot is cropped and missing serial number.",
    actionTarget: "Claim #310",
    resolved: false
  }
];

const INITIAL_NOTIFICATIONS = [
  { text: "Potential match found for your MacBook Air M2 report.", time: "10m ago" },
  { text: "Your claim for Lab & Locker Keychain was approved.", time: "2h ago" },
  { text: "Campus Safety logged AirPods Pro (2nd Gen) at Student Affairs.", time: "Yesterday" }
];

const SAMPLE_USERS = [
  { name: "Sarah", id: "202451635", dept: "CSE", role: "Student", status: "Active" },
  { name: "Tanvir Ahmed", id: "211071042", dept: "CSE", role: "Student", status: "Active" },
  { name: "Nafisa Karim", id: "221041189", dept: "BBA", role: "Student", status: "Active" },
  { name: "Campus Safety", id: "STF-104", dept: "Student Affairs", role: "Staff", status: "Verified" }
];
