// Category Filter Configuration
// Maps category IDs to their specific filter configurations

export interface FilterOption {
  value: string;
  label: string;
}

export interface FilterConfig {
  key: string;
  label: string;
  type: 'multi-select' | 'single-select' | 'range' | 'checkbox' | 'text';
  dataSource: 'variation' | 'product_details' | 'field' | 'pack_variant';
  dataPath?: string;
  options?: string[];
  isRequired?: boolean;
}

export interface CategoryFilterConfig {
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  filters: FilterConfig[];
}

// Category IDs from the database
export const CATEGORY_IDS = {
  FASHION: '17c0908d-8a86-4c04-873d-92648db61a2f',
  ELECTRONICS: '1e23eb0d-b16e-4055-85ab-7206b3d4cf1f',
  HOME_FURNITURE: '448dfbf3-8227-46e8-963d-c97e6d21bdd9',
  BEAUTY_COSMETICS: 'efe28755-f42e-4b65-a609-398fb4275629',
  SPORTS_OUTDOOR: '1d04caf3-4422-4a1f-b332-55d51a6c5437',
  FOOD_BEVERAGE: '0da847c2-02a7-458a-b26a-b9e728705596',
  BOOKS_MEDIA: 'bef41a67-abe5-43c7-b7f5-f48057365428',
  FOOTWEAR: '12345678-1234-5678-9abc-def012345678',
  MOTHER_BABY_TOY: '23456789-2345-6789-abcd-ef0123456789',
  AUTO_HARDWARE_GARDEN: '34567890-3456-7890-bcde-f01234567890',
  PET_SHOP: '45678901-4567-8901-cdef-012345678901',
  OFFICE_STATIONERY: '56789012-5678-9012-def0-123456789012',
} as const;

// Common colors used across categories
export const COMMON_COLORS = [
  'Black', 'White', 'Red', 'Blue', 'Green', 'Yellow', 'Pink', 'Purple',
  'Orange', 'Brown', 'Grey', 'Navy', 'Beige', 'Khaki', 'Multi-Color'
];

// Common sizes used for clothing
export const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL'];

// Shoe sizes
export const SHOE_SIZES = [
  '20', '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '39', '40',
  '41', '42', '43', '44', '45', '46', '47', '48'
];

// Category-specific filter configurations
export const categoryFilterConfigs: Record<string, CategoryFilterConfig> = {
  // =====================================================
  // 1. FASHION
  // =====================================================
  [CATEGORY_IDS.FASHION]: {
    categoryId: CATEGORY_IDS.FASHION,
    categoryName: 'Fashion',
    categorySlug: 'fashion',
    filters: [
      {
        key: 'gender',
        label: 'Gender',
        type: 'single-select',
        dataSource: 'product_details',
        dataPath: 'Gender',
        options: ['Women', 'Men', 'Unisex', 'Kids', 'Boys', 'Girls'],
      },
      {
        key: 'productType',
        label: 'Product Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ProductType',
        options: ['T-shirt', 'Shirt', 'Blouse', 'Sweatshirt', 'Sweater', 'Jacket', 'Coat', 'Pants', 'Skirt', 'Shorts', 'Dress', 'Jumpsuit', 'Cardigan', 'Vest', 'Hoodie'],
      },
      {
        key: 'style',
        label: 'Style',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Style',
        options: ['Casual', 'Formal', 'Sportswear', 'Streetwear', 'Classic', 'Outdoor', 'Bohemian', 'Vintage', 'Modern', 'Oversize', 'Elegant', 'Minimal'],
      },
      {
        key: 'material',
        label: 'Material',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Material',
        options: ['Cotton', 'Polyester', 'Linen', 'Wool', 'Denim', 'Viscose', 'Blended Fabrics', 'Velvet', 'Satin', 'Silk', 'Suede', 'Leather', 'Synthetic'],
      },
      {
        key: 'season',
        label: 'Season',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Season',
        options: ['Spring/Summer', 'Fall/Winter', 'All-Season'],
      },
      {
        key: 'bagType',
        label: 'Bag Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'BagType',
        options: ['Backpack', 'Tote', 'Shoulder Bag', 'Crossbody', 'Travel Bag', 'Business/Laptop Bag', 'Clutch', 'Waist Bag', 'Gym Bag', 'Handbag', 'Wallet'],
      },
      {
        key: 'stone',
        label: 'Stone/Detail',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Stone',
        options: ['Zircon', 'Crystal', 'Pearl', 'Natural Stone', 'Diamond', 'Gold Plated', 'Silver Plated', 'None'],
      },
    ],
  },

  // =====================================================
  // 2. ELECTRONICS
  // =====================================================
  [CATEGORY_IDS.ELECTRONICS]: {
    categoryId: CATEGORY_IDS.ELECTRONICS,
    categoryName: 'Electronics',
    categorySlug: 'electronics',
    filters: [
      {
        key: 'productType',
        label: 'Product Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ProductType',
        options: ['Smartphone', 'Laptop', 'Tablet', 'Smartwatch', 'Wireless Earbuds', 'LED TV', 'DSLR Camera', 'PlayStation', 'Xbox', 'Charger', 'Case', 'Screen Protector', 'Power Bank', 'Monitor', 'Keyboard', 'Mouse', 'Headphones', 'Speaker'],
      },
      {
        key: 'operatingSystem',
        label: 'Operating System',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'OperatingSystem',
        options: ['iOS', 'Android', 'Windows', 'macOS', 'Linux', 'HarmonyOS', 'iPadOS', 'Chrome OS', 'Wear OS'],
      },
      {
        key: 'processor',
        label: 'Processor',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Processor',
        options: ['Intel Core i3', 'Intel Core i5', 'Intel Core i7', 'Intel Core i9', 'AMD Ryzen 3', 'AMD Ryzen 5', 'AMD Ryzen 7', 'AMD Ryzen 9', 'Apple M1', 'Apple M2', 'Apple M3', 'Qualcomm Snapdragon', 'MediaTek'],
      },
      {
        key: 'ram',
        label: 'RAM',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'RAM',
        options: ['2GB', '3GB', '4GB', '6GB', '8GB', '12GB', '16GB', '32GB', '64GB+'],
      },
      {
        key: 'storage',
        label: 'Storage',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Storage',
        options: ['32GB', '64GB', '128GB', '256GB', '512GB', '1TB', '2TB+'],
      },
      {
        key: 'storageType',
        label: 'Storage Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'StorageType',
        options: ['HDD', 'SSD', 'Hybrid (HDD+SSD)', 'eMMC', 'NVMe SSD'],
      },
      {
        key: 'displayType',
        label: 'Display Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'DisplayType',
        options: ['LCD', 'LED', 'OLED', 'AMOLED', 'Super AMOLED', 'IPS', 'QLED', 'Mini-LED', 'Retina'],
      },
      {
        key: 'screenSize',
        label: 'Screen Size',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ScreenSize',
        options: ['4.5"-5.4"', '5.5"-6.1"', '6.2"-6.7"', '6.8"+', '10"-11"', '12"-13"', '14"-15.6"', '16"-17"+', '24"-32"', '40"-49"', '50"-65"', '70"+'],
      },
      {
        key: 'connectivity',
        label: 'Connectivity',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Connectivity',
        options: ['4G', '5G', 'Wi-Fi 5', 'Wi-Fi 6', 'Wi-Fi 6E', 'Bluetooth 5.0', 'Bluetooth 5.1', 'Bluetooth 5.2', 'Bluetooth 5.3', 'NFC', 'USB-C', 'Thunderbolt'],
      },
      {
        key: 'specialFeatures',
        label: 'Special Features',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'SpecialFeatures',
        options: ['Fast Charging', 'Wireless Charging', 'Water Resistant (IP67/IP68)', 'Face ID', 'Fingerprint Sensor', 'Dual SIM', 'Stylus Support', 'Foldable', 'Touchscreen', 'Backlit Keyboard', 'ANC', 'HDR', 'Dolby Atmos'],
      },
    ],
  },

  // =====================================================
  // 3. HOME & FURNITURE
  // =====================================================
  [CATEGORY_IDS.HOME_FURNITURE]: {
    categoryId: CATEGORY_IDS.HOME_FURNITURE,
    categoryName: 'Home & Furniture',
    categorySlug: 'home-furniture',
    filters: [
      {
        key: 'productType',
        label: 'Product Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ProductType',
        options: ['Sofa', 'Table', 'Chair', 'Bed', 'Wardrobe', 'Curtain', 'Rug', 'Wall Art', 'Vase', 'Cookware', 'Dinnerware', 'Cutlery', 'Bedsheet', 'Towel', 'Pillow', 'Lamp', 'Chandelier', 'Storage Box', 'Shelf', 'Garden Chair', 'Plant Pot'],
      },
      {
        key: 'room',
        label: 'Room',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Room',
        options: ['Living Room', 'Bedroom', 'Dining Room', 'Kitchen', 'Bathroom', 'Office', 'Kids Room', 'Balcony', 'Garden'],
      },
      {
        key: 'style',
        label: 'Style',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Style',
        options: ['Modern', 'Classic', 'Minimalist', 'Scandinavian', 'Industrial', 'Rustic', 'Vintage', 'Mid-Century', 'Bohemian', 'Contemporary'],
      },
      {
        key: 'material',
        label: 'Material',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Material',
        options: ['Solid Wood (Oak)', 'Solid Wood (Walnut)', 'Solid Wood (Pine)', 'MDF', 'Chipboard', 'Metal', 'Fabric', 'Leather', 'Velvet', 'Rattan', 'Glass', 'Ceramic', 'Porcelain', 'Stainless Steel', 'Plastic', 'Cotton', 'Linen'],
      },
      {
        key: 'features',
        label: 'Features',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Features',
        options: ['Storage Space', 'Foldable', 'Extendable', 'Modular', 'Assembled', 'Ready-to-Assemble', 'Washable', 'Waterproof', 'UV Resistant', 'Dishwasher Safe', 'Microwave Safe'],
      },
      {
        key: 'lightType',
        label: 'Light Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'LightType',
        options: ['LED', 'Halogen', 'Incandescent', 'Smart Bulb'],
      },
      {
        key: 'powerSource',
        label: 'Power Source',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'PowerSource',
        options: ['Electric', 'Battery', 'Solar', 'Candle'],
      },
      {
        key: 'assemblyRequired',
        label: 'Assembly Required',
        type: 'single-select',
        dataSource: 'product_details',
        dataPath: 'AssemblyRequired',
        options: ['Yes (DIY)', 'No (Fully Assembled)', 'Professional Installation Included'],
      },
    ],
  },

  // =====================================================
  // 4. BEAUTY & COSMETICS
  // =====================================================
  [CATEGORY_IDS.BEAUTY_COSMETICS]: {
    categoryId: CATEGORY_IDS.BEAUTY_COSMETICS,
    categoryName: 'Beauty & Cosmetics',
    categorySlug: 'beauty-cosmetics',
    filters: [
      {
        key: 'productType',
        label: 'Product Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ProductType',
        options: ['Moisturizer', 'Cleanser', 'Serum', 'Mask', 'Lipstick', 'Foundation', 'Mascara', 'Shampoo', 'Conditioner', 'Hair Oil', 'Perfume', 'Cologne', 'Body Lotion', 'Shower Gel', 'Nail Polish', 'Nail Care Kit', 'Razor', 'Aftershave', 'Toothpaste', 'Deodorant'],
      },
      {
        key: 'skinType',
        label: 'Skin Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'SkinType',
        options: ['All Skin Types', 'Dry', 'Oily', 'Combination', 'Sensitive', 'Acne-Prone', 'Mature'],
      },
      {
        key: 'hairType',
        label: 'Hair Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'HairType',
        options: ['All Hair Types', 'Dry', 'Oily', 'Normal', 'Curly', 'Straight', 'Wavy', 'Color-Treated', 'Damaged'],
      },
      {
        key: 'ingredients',
        label: 'Ingredients',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Ingredients',
        options: ['Natural', 'Organic', 'Vegan', 'Cruelty-Free', 'Chemical-Based', 'Paraben-Free', 'Sulfate-Free', 'Alcohol-Free', 'Fragrance-Free', 'Hypoallergenic'],
      },
      {
        key: 'concerns',
        label: 'Concerns/Benefits',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Concerns',
        options: ['Anti-Aging', 'Hydrating', 'Brightening', 'Acne Treatment', 'Sun Protection', 'Anti-Wrinkle', 'Firming', 'Volume', 'Hair Growth', 'Anti-Dandruff', 'Whitening'],
      },
      {
        key: 'gender',
        label: 'Gender',
        type: 'single-select',
        dataSource: 'product_details',
        dataPath: 'Gender',
        options: ['Women', 'Men', 'Unisex'],
      },
      {
        key: 'spf',
        label: 'SPF Level',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'SPF',
        options: ['SPF 15', 'SPF 30', 'SPF 50', 'SPF 50+'],
      },
      {
        key: 'fragranceFamily',
        label: 'Fragrance Family',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'FragranceFamily',
        options: ['Floral', 'Woody', 'Fresh', 'Oriental', 'Fruity', 'Citrus', 'Spicy'],
      },
      {
        key: 'finishType',
        label: 'Finish Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'FinishType',
        options: ['Matte', 'Glossy', 'Satin', 'Dewy', 'Natural'],
      },
    ],
  },

  // =====================================================
  // 5. SPORTS & OUTDOOR
  // =====================================================
  [CATEGORY_IDS.SPORTS_OUTDOOR]: {
    categoryId: CATEGORY_IDS.SPORTS_OUTDOOR,
    categoryName: 'Sports & Outdoor',
    categorySlug: 'sports-outdoor',
    filters: [
      {
        key: 'productType',
        label: 'Product Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ProductType',
        options: ['Treadmill', 'Dumbbell', 'Yoga Mat', 'Resistance Band', 'Tent', 'Sleeping Bag', 'Backpack', 'Sports Shoes', 'Tracksuit', 'Football', 'Basketball', 'Swimsuit', 'Goggles', 'Ski Jacket', 'Snowboard', 'Bicycle', 'Helmet', 'Yoga Block'],
      },
      {
        key: 'gender',
        label: 'Gender',
        type: 'single-select',
        dataSource: 'product_details',
        dataPath: 'Gender',
        options: ['Women', 'Men', 'Unisex', 'Kids'],
      },
      {
        key: 'material',
        label: 'Material',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Material',
        options: ['Polyester', 'Nylon', 'Cotton', 'Spandex', 'Aluminum', 'Carbon Fiber', 'Steel', 'Rubber', 'Mesh', 'Gore-Tex', 'EVA Foam'],
      },
      {
        key: 'usage',
        label: 'Usage/Activity',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Usage',
        options: ['Fitness/Gym', 'Running', 'Cycling', 'Swimming', 'Football', 'Basketball', 'Hiking', 'Camping', 'Climbing', 'Skiing', 'Yoga', 'Pilates', 'Training'],
      },
      {
        key: 'features',
        label: 'Features',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Features',
        options: ['Waterproof', 'Breathable', 'Lightweight', 'Foldable', 'Adjustable', 'UV Protection', 'Quick-Dry', 'Anti-Slip', 'Reflective', 'Padded'],
      },
      {
        key: 'season',
        label: 'Season',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Season',
        options: ['Summer', 'Winter', 'All-Season'],
      },
      {
        key: 'skillLevel',
        label: 'Skill Level',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'SkillLevel',
        options: ['Beginner', 'Intermediate', 'Advanced', 'Professional'],
      },
      {
        key: 'resistanceLevel',
        label: 'Resistance Level',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ResistanceLevel',
        options: ['Light', 'Medium', 'Heavy', 'Extra Heavy'],
      },
    ],
  },

  // =====================================================
  // 6. FOOD & BEVERAGE
  // =====================================================
  [CATEGORY_IDS.FOOD_BEVERAGE]: {
    categoryId: CATEGORY_IDS.FOOD_BEVERAGE,
    categoryName: 'Food & Beverage',
    categorySlug: 'food-beverage',
    filters: [
      {
        key: 'productType',
        label: 'Product Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ProductType',
        options: ['Fruits', 'Vegetables', 'Milk', 'Cheese', 'Yogurt', 'Eggs', 'Chicken', 'Beef', 'Fish', 'Bread', 'Pastry', 'Water', 'Juice', 'Coffee', 'Tea', 'Soda', 'Chips', 'Cookies', 'Chocolate', 'Pasta', 'Rice', 'Canned Beans', 'Pizza', 'Ice Cream', 'Cereal', 'Oats', 'Ketchup', 'Oil', 'Spices'],
      },
      {
        key: 'packageType',
        label: 'Package Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'PackageType',
        options: ['Single Unit', 'Multi-Pack (2-pack)', 'Multi-Pack (4-pack)', 'Multi-Pack (6-pack)', 'Family Size', 'Bulk Pack', 'Can', 'Bottle', 'Box', 'Bag', 'Jar', 'Carton', 'Tetra Pack'],
      },
      {
        key: 'organic',
        label: 'Organic/Natural',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Organic',
        options: ['Organic', 'Natural', 'Conventional', 'GMO-Free', 'Non-GMO'],
      },
      {
        key: 'dietary',
        label: 'Dietary',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Dietary',
        options: ['Gluten-Free', 'Sugar-Free', 'Lactose-Free', 'Vegan', 'Vegetarian', 'Keto', 'Paleo', 'Halal', 'Kosher', 'Low Sodium', 'Low Fat'],
      },
      {
        key: 'origin',
        label: 'Origin',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Origin',
        options: ['Local/Domestic', 'Imported', 'Aegean', 'Mediterranean', 'Black Sea', 'Marmara', 'Central Anatolia'],
      },
      {
        key: 'shelfLife',
        label: 'Shelf Life',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ShelfLife',
        options: ['1 Week', '2 Weeks', '1 Month', '2-3 Months', '3-6 Months', '6-12 Months', '12+ Months'],
      },
      {
        key: 'allergens',
        label: 'Allergens',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Allergens',
        options: ['Contains Nuts', 'Contains Dairy', 'Contains Gluten', 'Contains Eggs', 'Contains Soy', 'Contains Fish', 'Allergen-Free'],
      },
      {
        key: 'flavor',
        label: 'Flavor/Variant',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Flavor',
        options: ['Original', 'Chocolate', 'Vanilla', 'Strawberry', 'Lemon', 'Orange', 'Spicy', 'BBQ', 'Salt & Vinegar'],
      },
      {
        key: 'foodForm',
        label: 'Food Form',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'FoodForm',
        options: ['Fresh', 'Canned', 'Frozen', 'Dried', 'Pickled', 'Smoked'],
      },
    ],
  },

  // =====================================================
  // 7. BOOKS & MEDIA
  // =====================================================
  [CATEGORY_IDS.BOOKS_MEDIA]: {
    categoryId: CATEGORY_IDS.BOOKS_MEDIA,
    categoryName: 'Books & Media',
    categorySlug: 'books-media',
    filters: [
      {
        key: 'productType',
        label: 'Product Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ProductType',
        options: ['Novel', 'Textbook', 'Comic', 'Biography', 'CD', 'Vinyl', 'Digital Album', 'Guitar', 'Piano', 'Drums', 'Board Game', 'Puzzle', 'Card Game', 'Action Figure', 'Trading Cards', 'Paint', 'Model Kit', 'Knitting Supplies'],
      },
      {
        key: 'genre',
        label: 'Genre/Category',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Genre',
        options: ['Fiction', 'Non-Fiction', 'Sci-Fi', 'Fantasy', 'Mystery', 'Romance', 'Biography', 'History', 'Self-Help', "Children's", 'Pop', 'Rock', 'Classical', 'Jazz', 'Hip-Hop', 'Electronic', 'Strategy', 'Educational', 'Party', 'Family'],
      },
      {
        key: 'language',
        label: 'Language',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Language',
        options: ['Turkish', 'English', 'German', 'French', 'Spanish', 'Arabic', 'Russian', 'Multi-Language', 'Language Independent'],
      },
      {
        key: 'format',
        label: 'Format',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Format',
        options: ['Paperback', 'Hardcover', 'E-Book', 'Audiobook', 'CD', 'Vinyl (LP)', 'Cassette', 'Digital Download', 'Physical', 'Digital'],
      },
      {
        key: 'ageGroup',
        label: 'Age Group',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'AgeGroup',
        options: ['0-3 years', '4-6 years', '7-9 years', '10-12 years', 'Teen (13-17)', 'Adult (18+)', 'All Ages'],
      },
      {
        key: 'skillLevel',
        label: 'Skill Level',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'SkillLevel',
        options: ['Beginner', 'Intermediate', 'Advanced', 'Professional'],
      },
      {
        key: 'playerCount',
        label: 'Player Count',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'PlayerCount',
        options: ['1 Player (Solo)', '2 Players', '2-4 Players', '4-6 Players', '6+ Players'],
      },
      {
        key: 'specialEdition',
        label: 'Special Edition',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'SpecialEdition',
        options: ['First Edition', 'Limited Edition', 'Deluxe Edition', "Collector's Edition", 'Signed Copy', 'Remastered', 'Colored Vinyl'],
      },
    ],
  },

  // =====================================================
  // 8. FOOTWEAR
  // =====================================================
  [CATEGORY_IDS.FOOTWEAR]: {
    categoryId: CATEGORY_IDS.FOOTWEAR,
    categoryName: 'Footwear',
    categorySlug: 'footwear',
    filters: [
      {
        key: 'shoeType',
        label: 'Shoe Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ShoeType',
        options: ['Sneakers', 'Casual Shoes', 'Formal Shoes', 'Boots', 'Sandals', 'Slippers', 'Sports Shoes', 'Loafers', 'Heels', 'Flats', 'Espadrilles', 'Ankle Boots', 'Outdoor/Trekking', 'Safety Shoes'],
      },
      {
        key: 'gender',
        label: 'Gender',
        type: 'single-select',
        dataSource: 'product_details',
        dataPath: 'Gender',
        options: ['Women', 'Men', 'Unisex', 'Kids (Boys)', 'Kids (Girls)'],
      },
      {
        key: 'material',
        label: 'Material',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Material',
        options: ['Genuine Leather', 'Synthetic Leather', 'Textile', 'Canvas', 'Mesh', 'Suede', 'Nubuck', 'Rubber'],
      },
      {
        key: 'soleMaterial',
        label: 'Sole Material',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'SoleMaterial',
        options: ['Rubber', 'EVA', 'Polyurethane (PU)', 'Thermoplastic Rubber (TPR)', 'Leather'],
      },
      {
        key: 'style',
        label: 'Style/Occasion',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Style',
        options: ['Daily Wear', 'Sports/Running', 'Formal/Business', 'Outdoor/Hiking', 'Indoor', 'Beach', 'Wedding/Special Events'],
      },
      {
        key: 'features',
        label: 'Features',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Features',
        options: ['Waterproof', 'Breathable', 'Non-Slip', 'Orthopedic', 'Memory Foam', 'Lightweight', 'Steel Toe'],
      },
      {
        key: 'heelType',
        label: 'Heel Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'HeelType',
        options: ['Flat', 'Low Heel (1-3cm)', 'Mid Heel (4-7cm)', 'High Heel (8cm+)', 'Wedge', 'Platform', 'Stiletto'],
      },
      {
        key: 'closureType',
        label: 'Closure Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ClosureType',
        options: ['Lace-Up', 'Slip-On', 'Velcro', 'Zipper', 'Buckle', 'Elastic'],
      },
      {
        key: 'season',
        label: 'Season',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Season',
        options: ['Spring/Summer', 'Fall/Winter', 'All-Season'],
      },
    ],
  },

  // =====================================================
  // 9. MOTHER, BABY & TOY
  // =====================================================
  [CATEGORY_IDS.MOTHER_BABY_TOY]: {
    categoryId: CATEGORY_IDS.MOTHER_BABY_TOY,
    categoryName: 'Mother, Baby & Toy',
    categorySlug: 'mother-baby-toy',
    filters: [
      {
        key: 'productType',
        label: 'Product Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ProductType',
        options: ['Stroller', 'Car Seat', 'Baby Carrier', 'Crib', 'Changing Table', 'Bottle', 'High Chair', 'Diapers', 'Wipes', 'Baby Monitor', 'Thermometer', 'Educational Toy', 'Doll', 'Desk', 'Chair', 'T-shirt', 'Dress', 'Romper'],
      },
      {
        key: 'ageRange',
        label: 'Age Range',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'AgeRange',
        options: ['0-3 Months', '3-6 Months', '6-12 Months', '1-2 Years', '2-3 Years', '3-5 Years', '5-7 Years', '7-12 Years'],
      },
      {
        key: 'gender',
        label: 'Gender',
        type: 'single-select',
        dataSource: 'product_details',
        dataPath: 'Gender',
        options: ['Boy', 'Girl', 'Unisex'],
      },
      {
        key: 'material',
        label: 'Material',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Material',
        options: ['Cotton', 'Organic Cotton', 'Polyester', 'Plastic', 'Wood', 'Metal', 'Fabric', 'Silicone', 'BPA-Free Plastic'],
      },
      {
        key: 'features',
        label: 'Features',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Features',
        options: ['Convertible', 'Foldable', 'Portable', 'Adjustable', 'Washable', 'Safety Certified', 'Non-Toxic', 'Hypoallergenic', 'Waterproof', 'Educational'],
      },
      {
        key: 'safetyStandards',
        label: 'Safety Standards',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'SafetyStandards',
        options: ['EN 1888 (Strollers)', 'ECE R44/04 (Car Seats)', 'ASTM Certified', 'CE Certified'],
      },
      {
        key: 'specialNeeds',
        label: 'Special Needs',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'SpecialNeeds',
        options: ['Sensitive Skin', 'Hypoallergenic', 'Fragrance-Free', 'Dermatologically Tested'],
      },
    ],
  },

  // =====================================================
  // 10. AUTO, HARDWARE & GARDEN
  // =====================================================
  [CATEGORY_IDS.AUTO_HARDWARE_GARDEN]: {
    categoryId: CATEGORY_IDS.AUTO_HARDWARE_GARDEN,
    categoryName: 'Auto, Hardware & Garden',
    categorySlug: 'auto-hardware-garden',
    filters: [
      {
        key: 'productType',
        label: 'Product Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ProductType',
        options: ['Engine Parts', 'Brake System', 'Filters', 'Tires', 'Car Charger', 'Seat Cover', 'Dash Cam', 'Motorcycle Helmet', 'Gloves', 'Drill', 'Hammer', 'Saw', 'Screws', 'Nails', 'Switches', 'Cables', 'Pipes', 'Faucets', 'Paint', 'Brushes'],
      },
      {
        key: 'vehicleType',
        label: 'Vehicle Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'VehicleType',
        options: ['Car', 'Motorcycle', 'Truck', 'SUV', 'Van', 'Universal'],
      },
      {
        key: 'vehicleMake',
        label: 'Vehicle Make',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'VehicleMake',
        options: ['Toyota', 'Honda', 'Ford', 'BMW', 'Mercedes', 'Volkswagen', 'Hyundai', 'Renault', 'Fiat', 'Peugeot', 'Opel', 'Audi', 'Nissan', 'Mazda', 'Kia'],
      },
      {
        key: 'material',
        label: 'Material',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Material',
        options: ['Metal', 'Steel', 'Aluminum', 'Plastic', 'Rubber', 'Copper', 'PVC', 'Brass', 'Cast Iron'],
      },
      {
        key: 'partType',
        label: 'Part Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'PartType',
        options: ['OEM (Original Equipment)', 'Aftermarket', 'Universal', 'Genuine', 'Compatible'],
      },
      {
        key: 'powerSource',
        label: 'Power Source',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'PowerSource',
        options: ['Manual', 'Electric (Corded)', 'Battery-Powered (Cordless)', 'Pneumatic', 'Hydraulic', 'Gas-Powered'],
      },
      {
        key: 'voltage',
        label: 'Voltage',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Voltage',
        options: ['12V', '18V', '20V', '220V', '110V'],
      },
      {
        key: 'power',
        label: 'Power',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Power',
        options: ['500W', '750W', '1000W', '1500W', '2000W+'],
      },
      {
        key: 'application',
        label: 'Application',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Application',
        options: ['Car', 'Motorcycle', 'Truck', 'Home Use', 'Professional/Industrial', 'Construction'],
      },
      {
        key: 'certifications',
        label: 'Certifications',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Certifications',
        options: ['ISO Certified', 'CE Certified', 'DOT Approved'],
      },
    ],
  },

  // =====================================================
  // 11. PET SHOP
  // =====================================================
  [CATEGORY_IDS.PET_SHOP]: {
    categoryId: CATEGORY_IDS.PET_SHOP,
    categoryName: 'Pet Shop',
    categorySlug: 'pet-shop',
    filters: [
      {
        key: 'petType',
        label: 'Pet Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'PetType',
        options: ['Dog', 'Cat', 'Bird', 'Fish', 'Small Animals (Rabbit, Hamster, Guinea Pig)', 'Reptile'],
      },
      {
        key: 'productType',
        label: 'Product Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ProductType',
        options: ['Dry Food', 'Wet Food', 'Treats', 'Chew Toy', 'Interactive Toy', 'Pet Bed', 'Cat Tree', 'Food Bowl', 'Water Fountain', 'Leash', 'Collar', 'Harness', 'Brush', 'Shampoo', 'Vitamins', 'Flea Treatment', 'Cage', 'Aquarium', 'Litter Box', 'Waste Bags'],
      },
      {
        key: 'petSize',
        label: 'Pet Size',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'PetSize',
        options: ['Extra Small (0-5kg)', 'Small (5-10kg)', 'Medium (10-20kg)', 'Large (20-30kg)', 'Extra Large (30kg+)'],
      },
      {
        key: 'petAge',
        label: 'Pet Age',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'PetAge',
        options: ['Puppy/Kitten', 'Junior', 'Adult', 'Senior', 'All Life Stages'],
      },
      {
        key: 'material',
        label: 'Material',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Material',
        options: ['Plastic', 'Fabric', 'Rubber', 'Stainless Steel', 'Wood', 'Leather', 'Nylon', 'Ceramic', 'Glass'],
      },
      {
        key: 'features',
        label: 'Features',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Features',
        options: ['Washable', 'Waterproof', 'Chew-Resistant', 'Non-Toxic', 'Foldable', 'Adjustable', 'Automatic', 'Reflective', 'Orthopedic'],
      },
      {
        key: 'flavor',
        label: 'Flavor',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Flavor',
        options: ['Chicken', 'Beef', 'Fish', 'Lamb', 'Turkey', 'Vegetarian', 'Mixed'],
      },
      {
        key: 'foodForm',
        label: 'Food Form',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'FoodForm',
        options: ['Dry Food (Kibble)', 'Wet Food (Canned)', 'Semi-Moist', 'Freeze-Dried', 'Raw'],
      },
      {
        key: 'specialDiet',
        label: 'Special Diet',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'SpecialDiet',
        options: ['Grain-Free', 'Organic', 'Hypoallergenic', 'Weight Management', 'Sensitive Stomach', 'High Protein', 'Low Fat', 'Dental Care'],
      },
    ],
  },

  // =====================================================
  // 12. OFFICE & STATIONERY
  // =====================================================
  [CATEGORY_IDS.OFFICE_STATIONERY]: {
    categoryId: CATEGORY_IDS.OFFICE_STATIONERY,
    categoryName: 'Office & Stationery',
    categorySlug: 'office-stationery',
    filters: [
      {
        key: 'productType',
        label: 'Product Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'ProductType',
        options: ['Pen', 'Pencil', 'Marker', 'Notebook', 'Copy Paper', 'Sticky Notes', 'Binder', 'Folder', 'File Box', 'Stapler', 'Desk Organizer', 'Calculator', 'Office Chair', 'Desk', 'Paint', 'Canvas', 'Brush', 'Backpack', 'Lunch Box', 'Whiteboard', 'Poster Board'],
      },
      {
        key: 'bindingType',
        label: 'Binding Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'BindingType',
        options: ['Spiral', 'Hardbound', 'Softbound', 'Stapled', 'Ring Binder (2-ring)', 'Ring Binder (3-ring)', 'Ring Binder (4-ring)'],
      },
      {
        key: 'paperType',
        label: 'Paper Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'PaperType',
        options: ['Ruled/Lined', 'Blank', 'Grid/Graph', 'Dotted', 'Mixed'],
      },
      {
        key: 'material',
        label: 'Material',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Material',
        options: ['Paper', 'Cardboard', 'Plastic', 'Metal', 'Wood', 'Fabric', 'Leather'],
      },
      {
        key: 'usageType',
        label: 'Usage Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'UsageType',
        options: ['Office', 'School', 'University', 'Art/Creative', 'Professional', 'Home'],
      },
      {
        key: 'features',
        label: 'Features',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'Features',
        options: ['Refillable', 'Erasable', 'Waterproof', 'Recycled', 'Acid-Free', 'Archival Quality', 'Perforated Pages', 'Pocket Dividers'],
      },
      {
        key: 'inkType',
        label: 'Ink Type',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'InkType',
        options: ['Ballpoint', 'Gel', 'Rollerball', 'Fountain', 'Permanent', 'Erasable'],
      },
      {
        key: 'leadSize',
        label: 'Lead Size',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'LeadSize',
        options: ['0.3mm', '0.5mm', '0.7mm', '0.9mm', '2mm'],
      },
      {
        key: 'gsm',
        label: 'Paper Weight (GSM)',
        type: 'multi-select',
        dataSource: 'product_details',
        dataPath: 'GSM',
        options: ['70 GSM', '80 GSM', '100 GSM', '120 GSM'],
      },
    ],
  },
};

// Map DB category slugs (from add_full_categories) to config keys for filter lookup
export const CATEGORY_SLUG_TO_CONFIG: Record<string, string> = {
  'fashion-clothing-accessories': CATEGORY_IDS.FASHION,
  'footwear': CATEGORY_IDS.FOOTWEAR,
  'electronics': CATEGORY_IDS.ELECTRONICS,
  'home-living-decoration': CATEGORY_IDS.HOME_FURNITURE,
  'cosmetics-personal-care': CATEGORY_IDS.BEAUTY_COSMETICS,
  'mother-baby-toy': CATEGORY_IDS.MOTHER_BABY_TOY,
  'sports-outdoor': CATEGORY_IDS.SPORTS_OUTDOOR,
  'supermarket-food': CATEGORY_IDS.FOOD_BEVERAGE,
  'books-music-movies-hobby': CATEGORY_IDS.BOOKS_MEDIA,
  'auto-hardware-garden': CATEGORY_IDS.AUTO_HARDWARE_GARDEN,
  'pet-shop': CATEGORY_IDS.PET_SHOP,
  'office-stationery': CATEGORY_IDS.OFFICE_STATIONERY,
};

// Slugs that show Colors filter (fashion, footwear, mother-baby)
export const SLUGS_WITH_COLORS = ['fashion-clothing-accessories', 'footwear', 'mother-baby-toy'];

// Slugs that show Sizes filter (fashion, footwear)
export const SLUGS_WITH_SIZES = ['fashion-clothing-accessories', 'footwear'];

// Helper function to get filters for a category
export function getFiltersForCategory(categoryId: string): FilterConfig[] {
  const config = categoryFilterConfigs[categoryId];
  return config ? config.filters : [];
}

// Helper to get filters by category slug (for retail page)
export function getFiltersForCategorySlug(slug: string): FilterConfig[] {
  const configKey = CATEGORY_SLUG_TO_CONFIG[slug];
  return configKey ? getFiltersForCategory(configKey) : [];
}

// Helper function to check if a category has specific filters
export function categoryHasFilters(categoryId: string): boolean {
  return !!categoryFilterConfigs[categoryId];
}

// Get all category IDs that have filter configurations
export function getCategoriesWithFilters(): string[] {
  return Object.keys(categoryFilterConfigs);
}

// Map category display-names to DB slugs (for exchange pages where only names are available)
export const CATEGORY_NAME_TO_SLUG: Record<string, string> = {
  // From categoryFilterConfigs short names
  ...Object.values(categoryFilterConfigs).reduce(
    (acc, cfg) => {
      acc[cfg.categoryName] = cfg.categorySlug;
      acc[cfg.categoryName.toLowerCase()] = cfg.categorySlug;
      return acc;
    },
    {} as Record<string, string>
  ),
  // Full DB names from categories table (may differ from config short names)
  'Fashion (Clothing & Accessories)': 'fashion-clothing-accessories',
  'fashion (clothing & accessories)': 'fashion-clothing-accessories',
  'Footwear': 'footwear',
  'Electronics': 'electronics',
  'Home, Living & Decoration': 'home-living-decoration',
  'home, living & decoration': 'home-living-decoration',
  'Cosmetics & Personal Care': 'cosmetics-personal-care',
  'cosmetics & personal care': 'cosmetics-personal-care',
  'Mother, Baby & Toy': 'mother-baby-toy',
  'mother, baby & toy': 'mother-baby-toy',
  'Sports & Outdoor': 'sports-outdoor',
  'sports & outdoor': 'sports-outdoor',
  'Supermarket & Food': 'supermarket-food',
  'supermarket & food': 'supermarket-food',
  'Books, Music, Movies & Hobby': 'books-music-movies-hobby',
  'books, music, movies & hobby': 'books-music-movies-hobby',
  'Auto, Hardware & Garden': 'auto-hardware-garden',
  'auto, hardware & garden': 'auto-hardware-garden',
  'Pet Shop': 'pet-shop',
  'pet shop': 'pet-shop',
  'Office & Stationery': 'office-stationery',
  'office & stationery': 'office-stationery',
};

// Resolve a category name (e.g. "Fashion") to its DB slug (e.g. "fashion-clothing-accessories")
export function getCategorySlugFromName(name: string): string {
  return CATEGORY_NAME_TO_SLUG[name] || CATEGORY_NAME_TO_SLUG[name.toLowerCase()] || name;
}

// Get filters by category name instead of slug
export function getFiltersForCategoryName(name: string): FilterConfig[] {
  const slug = getCategorySlugFromName(name);
  return getFiltersForCategorySlug(slug);
}

// Check if a category name has colors/sizes
export function categoryNameHasColors(name: string): boolean {
  const slug = getCategorySlugFromName(name);
  return SLUGS_WITH_COLORS.includes(slug);
}

export function categoryNameHasSizes(name: string): boolean {
  const slug = getCategorySlugFromName(name);
  return SLUGS_WITH_SIZES.includes(slug);
}
