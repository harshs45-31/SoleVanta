// Run with:  npm run seed          (adds admin, categories, sample products if missing)
//            npm run seed -- --fresh (DELETES products/categories/orders/carts first, then re-adds)
const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
dotenv.config({ path: path.join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');

const uploadsDir = path.join(__dirname, '..', 'uploads');

// Draws a simple shoe illustration so the sample products have images without internet
const shoeSvg = (body, sole, accent, bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450" width="600" height="450">
<rect width="600" height="450" fill="${bg}"/>
<ellipse cx="300" cy="372" rx="215" ry="16" fill="#000" opacity=".12"/>
<path d="M70 300 C70 250 95 210 130 200 L205 185 C235 140 270 118 300 120 C335 124 345 170 385 195 C440 205 520 225 535 275 L535 312 C535 330 520 340 500 340 L105 340 C84 340 70 325 70 300 Z" fill="${body}"/>
<path d="M205 185 C240 215 300 225 345 200" stroke="${accent}" stroke-width="7" fill="none" stroke-linecap="round"/>
<path d="M248 150 l22 22 M278 138 l22 22 M310 138 l20 20" stroke="${accent}" stroke-width="6" stroke-linecap="round"/>
<path d="M120 255 C150 235 190 250 215 275" stroke="${accent}" stroke-width="6" fill="none" stroke-linecap="round" opacity=".9"/>
<path d="M62 322 L545 322 L545 348 C545 360 534 366 522 366 L90 366 C72 366 62 356 62 342 Z" fill="${sole}"/>
</svg>`;

const saveSvg = (file, svg) => fs.writeFileSync(path.join(uploadsDir, file), svg);

const categories = [
  ['Sneakers', 'Everyday statement sneakers'],
  ['Sports Shoes', 'Built for training and games'],
  ['Casual Shoes', 'Easy-going daily wear'],
  ['Formal Shoes', 'Polished shoes for office and occasions'],
  ['Running Shoes', 'Lightweight cushioning for long runs'],
  ['Sandals', 'Open, breezy and comfortable'],
];

const products = [
  ['Aurum Court Sneaker', 'Sneakers', 3499, [6, 7, 8, 9, 10], 25, true, '#F5F1E8', '#111111', '#C5A46D', '#E9E2D0', 'Clean leather-look court sneaker with a gold-stitched accent and cushioned insole.'],
  ['Noir Street Low', 'Sneakers', 2999, [6, 7, 8, 9, 10, 11], 30, true, '#111111', '#F5F1E8', '#C5A46D', '#D8D2C2', 'Matte black low-top sneaker that goes with everything.'],
  ['Cream Cloud Runner', 'Sneakers', 3799, [7, 8, 9, 10], 18, false, '#FFFFFF', '#C5A46D', '#111111', '#EDE7D8', 'Soft-sole everyday sneaker in off-white with a gold midsole.'],
  ['Velocity Pro Trainer', 'Sports Shoes', 4299, [6, 7, 8, 9, 10, 11], 22, true, '#1F3A5F', '#111111', '#C5A46D', '#DCD6C6', 'Stable training shoe with grippy outsole for gym and field sessions.'],
  ['Arena Court Max', 'Sports Shoes', 3899, [7, 8, 9, 10], 15, false, '#8C2F2F', '#F5F1E8', '#FFFFFF', '#E3DCCB', 'High-support court shoe with a reinforced toe cap.'],
  ['Walkabout Canvas', 'Casual Shoes', 1899, [6, 7, 8, 9, 10], 40, false, '#B9A27C', '#F5F1E8', '#111111', '#EFE9DA', 'Lightweight canvas casual shoe for all-day comfort.'],
  ['Weekend Loafer Sport', 'Casual Shoes', 2499, [6, 7, 8, 9], 20, true, '#6B4F3A', '#111111', '#C5A46D', '#E6DFCE', 'Slip-on casual with a padded collar and flexible sole.'],
  ['Heritage Oxford', 'Formal Shoes', 5499, [7, 8, 9, 10, 11], 12, true, '#2B1B12', '#111111', '#C5A46D', '#DDD5C2', 'Classic leather oxford with a polished finish. Made for the office and weddings.'],
  ['Boardroom Derby', 'Formal Shoes', 4999, [7, 8, 9, 10], 14, false, '#111111', '#2B2B2B', '#C5A46D', '#E4DDCB', 'Smooth black derby with a cushioned footbed for long workdays.'],
  ['Stride Lite Runner', 'Running Shoes', 4599, [6, 7, 8, 9, 10, 11], 28, true, '#E8E4D8', '#111111', '#C5A46D', '#D5CFBE', 'Breathable mesh runner with responsive foam for daily miles.'],
  ['Marathon Edge', 'Running Shoes', 5999, [7, 8, 9, 10], 10, false, '#C5A46D', '#111111', '#FFFFFF', '#EFE9DA', 'Race-day shoe with extra cushioning and a snug midfoot lock.'],
  ['Sahara Strap Sandal', 'Sandals', 1499, [6, 7, 8, 9, 10], 35, false, '#7A5C3E', '#111111', '#C5A46D', '#E9E2D0', 'Adjustable strap sandal with a contoured footbed.'],
  ['Coastline Slide', 'Sandals', 999, [6, 7, 8, 9, 10, 11], 50, false, '#111111', '#C5A46D', '#F5F1E8', '#E3DCCB', 'Easy slide sandal with soft cushioning for warm days.'],
];

(async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB:', mongoose.connection.name);
    fs.mkdirSync(uploadsDir, { recursive: true });

    if (process.argv.includes('--fresh')) {
      await Promise.all([Product.deleteMany({}), Category.deleteMany({}), Cart.deleteMany({}), Order.deleteMany({})]);
      console.log('Old products, categories, carts and orders removed.');
    }

    // Admin user
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@solevanta.com').toLowerCase();
    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: process.env.ADMIN_NAME || 'Solevanta Admin',
        email: adminEmail,
        phone: '9999999999',
        password: await bcrypt.hash(process.env.ADMIN_PASSWORD || 'Admin@12345', 10),
        role: 'admin',
      });
      console.log('Admin created:', adminEmail);
    } else console.log('Admin already exists:', adminEmail);

    // Categories
    for (const [name, description] of categories) {
      await Category.updateOne({ name }, { $setOnInsert: { name, description } }, { upsert: true });
    }
    console.log('Categories ready:', categories.length);

    // Products (only if collection is empty)
    if ((await Product.countDocuments()) === 0) {
      let i = 0;
      for (const [name, category, price, sizes, stock, isFeatured, body, sole, accent, bg, description] of products) {
        i += 1;
        const file = `seed-${i}.svg`;
        saveSvg(file, shoeSvg(body, sole, accent, bg));
        await Product.create({ name, category, price, sizes, stock, isFeatured, description, image: `/uploads/${file}` });
      }
      console.log('Sample products added:', products.length);
    } else console.log('Products already exist - skipped. Use "npm run seed -- --fresh" to reset.');

    console.log('\nSeed complete.');
    console.log(`Admin login -> email: ${adminEmail} | password: ${process.env.ADMIN_PASSWORD || 'Admin@12345'}`);
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err.message);
    process.exit(1);
  }
})();
