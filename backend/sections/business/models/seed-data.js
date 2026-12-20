// Demo content for the Business Section seed: sellers, buyers, businesses, products and review texts.
// Only used by models/seed.js. Edit names or prices here to change the demo data.

export const DEMO_SELLERS = [
  "Nusrat Jahan", "Arif Hossain", "Farhana Akter", "Tanvir Ahmed",
  "Sadia Rahman", "Rakib Hasan", "Mim Chowdhury", "Fahim Karim",
];

export const DEMO_BUYERS = [
  "Ayesha Siddiqua", "Rafi Islam", "Nabila Haque", "Imran Kabir", "Tasnim Ferdous",
  "Shafin Alam", "Lamia Sultana", "Zarif Mahmud", "Prova Das", "Nafis Rahman",
];

// Each business: name, logo photo, category, description, hours, place, products.
// Photos are Unsplash photo IDs (free to use), loaded from images.unsplash.com.
// Product rows: [name, price, stock, description, Unsplash photo ID]
// Shops that belong to the real student when an email is given to the seed.
export const MY_SHOP_NAMES = ["Sugar Rush Bakery", "Kantha Stories", "Pages & Pens", "Shona Jewels", "Green Nook Plants"];

export const DEMO_BUSINESSES = [
  {
    businessName: "Sugar Rush Bakery", logo: "1583338917451-face2751d8d5", category: "Bakery Items",
    description: "Homemade cakes, cupcakes and brownies baked fresh every morning in Badda. Custom birthday cakes on 2 days notice.",
    operatingHours: "Sat-Thu, 9 AM - 8 PM", address: "Merul Badda, near BRACU",
    products: [
      ["Chocolate Fudge Cake (1 lb)", 650, 8, "Rich dark chocolate sponge with fudge frosting.", "1603532648955-039310d9ed75"],
      ["Red Velvet Cupcake", 90, 40, "Soft red velvet with cream cheese topping.", "1614707267537-b85aaf00c4b7"],
      ["Walnut Brownie", 120, 30, "Gooey brownie loaded with walnuts.", "1563729784474-d77dbb933a9e"],
      ["Vanilla Sponge Cake (1 lb)", 500, 6, "Light vanilla cake, perfect for small parties.", "1621303837174-89787a7d4729"],
      ["Cinnamon Roll", 110, 25, "Fresh cinnamon roll with sugar glaze.", "1623334044303-241021148842"],
    ],
  },
  {
    businessName: "Biriyani Bhai", logo: "1782541370275-6761522e39d1", category: "Foods & Beverages",
    description: "Old Dhaka style kacchi and tehari delivered to campus at lunch time. Bulk orders for club events.",
    operatingHours: "Every day, 11 AM - 4 PM", address: "Aftabnagar",
    products: [
      ["Kacchi Biriyani (half)", 280, 30, "Mutton kacchi with aloo and borhani.", "1589302168068-964664d93dc0"],
      ["Beef Tehari", 180, 40, "Spicy beef tehari, Old Dhaka style.", "1631515243349-e0cb75fb8d3a"],
      ["Chicken Roast", 150, 35, "Wedding style chicken roast.", "1633945274405-b6c8069047b0"],
      ["Borhani (500 ml)", 70, 50, "Cold minty borhani.", "1563379091339-03b21ab4a4f8"],
      ["Firni Cup", 60, 40, "Creamy rice pudding.", "1716550781939-beb7d7247aae"],
    ],
  },
  {
    businessName: "Kantha Stories", logo: "1771479452306-6dad4a9fbec0", category: "Handmade Crafts",
    description: "Hand-stitched nakshi kantha bags, pouches and wall pieces made by student artists.",
    operatingHours: "Sun-Thu, 12 PM - 6 PM", address: "BRACU UB, ground floor stall",
    products: [
      ["Nakshi Kantha Tote Bag", 850, 12, "Cotton tote with hand embroidery.", "1766418393788-dc829192ab5f"],
      ["Embroidered Pouch", 350, 20, "Small zip pouch for phone and cards.", "1771409046893-d5c43a196743"],
      ["Wall Hanging (small)", 1200, 5, "Framed kantha art piece.", "1700212966732-4e0ebd08ad42"],
      ["Bookmark Set (3 pcs)", 150, 30, "Embroidered fabric bookmarks.", "1771409046945-917ec1c2e25a"],
    ],
  },
  {
    businessName: "Glow by Mim", logo: "1785581778868-79100f7fe56c", category: "Beauty & Personal Care",
    description: "Small-batch natural skincare: aloe gels, lip balms and herbal soaps. Gentle for sensitive skin.",
    operatingHours: "Every day, 10 AM - 10 PM (online)", address: "Banasree",
    products: [
      ["Aloe Vera Gel (100 g)", 320, 25, "Pure aloe gel for daily use.", "1585945037805-5fd82c2e60b1"],
      ["Strawberry Lip Balm", 180, 40, "Beeswax lip balm.", "1583209814683-c023dd293cc6"],
      ["Neem Herbal Soap", 150, 35, "Handmade neem and turmeric soap.", "1761864293811-d6e937225df4"],
      ["Rose Water Toner", 280, 20, "Refreshing rose water toner.", "1580870069867-74c57ee1bb07"],
      ["Coffee Face Scrub", 350, 15, "Coffee and honey exfoliating scrub.", "1608571423902-eed4a5ad8108"],
    ],
  },
  {
    businessName: "Bytefix Tech Help", logo: "1721333089073-215a56fd710c", category: "Technology",
    description: "Laptop cleaning, Windows install, RAM/SSD upgrades and phone screen guards. Fast campus service.",
    operatingHours: "Sun-Thu, 2 PM - 8 PM", address: "BRACU, 5th floor lounge",
    products: [
      ["Laptop Deep Cleaning", 600, 20, "Fan and keyboard cleaning plus thermal paste.", "1769085794397-9cde6d47233a"],
      ["Windows Install + Drivers", 500, 20, "Clean Windows install with all drivers.", "1602763288580-927cfda37a72"],
      ["SSD Upgrade Service", 400, 15, "Install and migrate to your new SSD.", "1620368523635-df9d83338fc1"],
      ["Tempered Glass Guard", 250, 40, "Screen guard with free fitting.", "1709102884400-b50ca1a12bc3"],
      ["USB-C Fast Cable", 300, 30, "1 m braided 60W cable.", "1620283085439-39620a1e21c4"],
    ],
  },
  {
    businessName: "Thread & Theory", logo: "1441984904996-e0b6ba687e04", category: "Dresses & Fashion",
    description: "Student-designed kurtis, printed tees and hoodies. Custom club t-shirts for events.",
    operatingHours: "Sat-Thu, 11 AM - 9 PM", address: "Rampura",
    products: [
      ["Block Print Kurti", 950, 15, "Cotton kurti with hand block print.", "1558769132-cb1aea458c5e"],
      ["BRACU Doodle Tee", 450, 30, "Soft cotton tee with campus doodles.", "1489987707025-afc232f7ea0f"],
      ["Winter Hoodie", 1350, 10, "Fleece hoodie, unisex sizes.", "1603400521630-9f2de124b33b"],
      ["Custom Club T-shirt", 380, 100, "Minimum 20 pieces, your logo printed.", "1532453288672-3a27e9be9efd"],
    ],
  },
  {
    businessName: "Pages & Pens", logo: "1456735190827-d1262f71b8a3", category: "Books & Stationery",
    description: "Used textbooks, handmade journals and exam stationery packs at student prices.",
    operatingHours: "Sun-Thu, 10 AM - 5 PM", address: "BRACU library corner",
    products: [
      ["Handmade Journal", 300, 25, "Kraft paper journal, 120 pages.", "1787640619073-3dcb10c316c4"],
      ["Exam Stationery Pack", 180, 50, "Pens, pencils, eraser, scale and calculator cover.", "1654931800100-2ecf6eee7c64"],
      ["Used CSE Textbook Bundle", 900, 6, "Data structures + discrete maths, good condition.", "1611758497398-5224931d155a"],
      ["Sticky Notes Set", 120, 40, "Pastel sticky notes, 5 colours.", "1513077202514-c511b41bd4c7"],
      ["Fountain Pen", 450, 12, "Refillable fountain pen with ink.", "1774878520736-6cacbcce1b7b"],
    ],
  },
  {
    businessName: "Tutor Hub BRACU", logo: "1522202176988-66273c2fd55f", category: "Education & Learning",
    description: "One-to-one and group tutoring by senior students for MAT, PHY and CSE courses.",
    operatingHours: "Every day, 4 PM - 10 PM", address: "Online or BRACU study rooms",
    products: [
      ["MAT110 Crash Session (2 h)", 500, 30, "Calculus problem solving before exams.", "1434030216411-0b793f4b4173"],
      ["CSE110 Python Help (1 h)", 400, 40, "Debug your labs and learn the basics.", "1616400619175-5beda3a17896"],
      ["PHY111 Group Session", 300, 25, "Group of 4-6 students, 2 hours.", "1600195077077-7c815f540a3d"],
      ["CV and LinkedIn Review", 350, 20, "Detailed feedback for internships.", "1488190211105-8b0e65b80b4e"],
    ],
  },
  {
    businessName: "Shona Jewels", logo: "1523252012848-c22188792c27", category: "Jewelry & Accessories",
    description: "Handmade oxidised earrings, beaded bracelets and resin keychains.",
    operatingHours: "Sat-Thu, 3 PM - 9 PM", address: "Mohakhali DOHS",
    products: [
      ["Oxidised Jhumka", 280, 30, "Lightweight oxidised earrings.", "1573227895118-8f8fa1172a09"],
      ["Beaded Bracelet", 180, 35, "Colourful glass bead bracelet.", "1766560360281-d3c264734a1f"],
      ["Resin Name Keychain", 220, 25, "Custom name with dried flowers.", "1679590988898-50c20140aec0"],
      ["Pearl Hair Clip Set", 250, 20, "Set of 4 pearl clips.", "1573227890085-12ab5d68a170"],
    ],
  },
  {
    businessName: "Green Nook Plants", logo: "1601985705806-5b9a71f6004f", category: "Home & Decor",
    description: "Indoor plants, painted pots and terrariums to make your room and desk greener.",
    operatingHours: "Every day, 9 AM - 7 PM", address: "Gulshan 1",
    products: [
      ["Money Plant in Pot", 350, 20, "Easy-care plant in a painted pot.", "1592150621744-aca64f48394a"],
      ["Succulent Trio", 450, 15, "Three mini succulents in a tray.", "1446071103084-c257b5f70672"],
      ["Glass Terrarium", 900, 8, "Mini garden in a glass jar.", "1604762524889-3e2fcc145683"],
      ["Hand-painted Pot", 220, 30, "Clay pot with folk art.", "1603436326446-74e2d65f3168"],
      ["Desk Bamboo", 300, 18, "Lucky bamboo in pebbles.", "1583753075968-1236ccb83c66"],
    ],
  },
];

// Short reviews; good ones are used more often than the mixed ones.
export const GOOD_REVIEWS = [
  "Loved it! Exactly as described.", "Fast delivery on campus, very friendly seller.",
  "Great quality for the price.", "Will definitely order again.", "Packaging was so neat.",
  "Best one I have tried near BRACU.", "Arrived on time before my class.", "Highly recommended!",
];
export const MIXED_REVIEWS = [
  "Good, but pickup was a bit late.", "Nice product, price is slightly high.",
  "Okay overall, small issue with size.", "Decent, expected a little better.",
];

export const INQUIRY_TEXTS = [
  "Do you take bulk orders for a club event?", "Can I pick it up after 5 PM?",
  "Is there any student discount?", "Do you deliver to Aftabnagar?", "Can you customise the colour?",
];
export const OWNER_REPLIES = [
  "Yes, sure! Message me the details.", "Yes, pickup till 7 PM is fine.",
  "10% off for orders above 1000 tk.", "Yes, delivery charge is 40 tk.",
];
