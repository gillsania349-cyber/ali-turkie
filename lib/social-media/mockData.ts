// Mock data for the social media platform

export interface User {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  bio?: string;
  followers: number;
  following: number;
  isVerified?: boolean;
  isOnline?: boolean;
}

export interface Comment {
  id: string;
  user: User;
  text: string;
  timestamp: Date;
  likes: number;
  replies?: Comment[];
}

export interface Post {
  id: string;
  type: 'post';
  user: User;
  image: string;
  images?: string[]; // Support for multi-image posts
  caption: string;
  likes: number;
  comments: number;
  shares?: number;
  timestamp: Date;
  isLiked?: boolean;
  hashtags?: string[];
  mentions?: string[];
}

export interface Reel {
  id: string;
  type: 'reel';
  user: User;
  thumbnail: string;
  video: string;
  caption: string;
  likes: number;
  comments: number;
  views: number;
  timestamp: Date;
}

export interface Product {
  id: string;
  type: 'product';
  user: User;
  image: string;
  title: string;
  brand?: string;
  price: number;
  category: string;
  condition?: 'new' | 'like-new' | 'good' | 'fair' | 'New' | 'Like New' | 'Good' | 'Fair';
  isShopItem?: boolean;
  likes?: number;
}

export interface Message {
  id: string;
  senderId: string;
  text: string;
  timestamp: Date;
  productId?: string;
  isRead?: boolean;
  type?: 'text' | 'voice' | 'product' | 'image';
  voiceDuration?: number;
}

export interface Conversation {
  id: string;
  user: User;
  lastMessage: Message;
  unread: number;
  productContext?: Product;
  isTyping?: boolean;
}

export interface Exchange {
  id: string;
  withUser: User;
  myItems: Product[];
  theirItems: Product[];
  status: 'pending' | 'accepted' | 'declined' | 'shipped' | 'completed';
  timestamp: Date;
}

export interface Notification {
  id: string;
  type: 'follow' | 'like' | 'comment' | 'swap' | 'message';
  user: User;
  text: string;
  timestamp: Date;
  read: boolean;
  postImage?: string;
  productImage?: string;
}

// Mock Users
export const mockUsers: User[] = [
  {
    id: '1',
    username: 'fashionista',
    displayName: 'Emma Style',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400',
    bio: 'Fashion & Lifestyle | NYC',
    followers: 12500,
    following: 890,
    isVerified: true
  },
  {
    id: '2',
    username: 'urbanwear',
    displayName: 'Jake Urban',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400',
    bio: 'Streetwear Collector',
    followers: 8200,
    following: 450
  },
  {
    id: '3',
    username: 'minimal.vibes',
    displayName: 'Sophia Min',
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400',
    bio: 'Minimalist Aesthetics',
    followers: 15600,
    following: 320,
    isVerified: true
  },
  {
    id: '4',
    username: 'retrofinds',
    displayName: 'Alex Vintage',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400',
    bio: 'Vintage Curator | LA',
    followers: 6700,
    following: 580
  },
  {
    id: '5',
    username: 'luxestyle',
    displayName: 'Victoria Lane',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400',
    bio: 'Luxury Fashion | Paris',
    followers: 24800,
    following: 210,
    isVerified: true
  },
  {
    id: '6',
    username: 'sneakerhead',
    displayName: 'Marcus Cole',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400',
    bio: 'Sneaker Culture | Collector',
    followers: 18900,
    following: 560
  },
  {
    id: '7',
    username: 'bohovibes',
    displayName: 'Luna Martinez',
    avatar: 'https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=400',
    bio: 'Bohemian Style | Free Spirit',
    followers: 9800,
    following: 420,
  },
  {
    id: '8',
    username: 'classicmenswear',
    displayName: 'Oliver Brooks',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400',
    bio: 'Tailored Elegance | London',
    followers: 13400,
    following: 380,
    isVerified: true
  }
];

// Mock Posts
export const mockPosts: Post[] = [
  {
    id: 'p1',
    type: 'post',
    user: mockUsers[0],
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800',
    caption: 'New season essentials 🖤',
    likes: 1243,
    comments: 89,
    timestamp: new Date('2026-03-05T10:30:00'),
    isLiked: false
  },
  {
    id: 'p2',
    type: 'post',
    user: mockUsers[1],
    image: 'https://images.unsplash.com/photo-1523398002811-999ca8dec234?w=800',
    caption: 'Streetwear never looked better',
    likes: 892,
    comments: 45,
    timestamp: new Date('2026-03-05T09:15:00')
  },
  {
    id: 'p3',
    type: 'post',
    user: mockUsers[2],
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800',
    caption: 'Clean lines, bold statements',
    likes: 2156,
    comments: 134,
    timestamp: new Date('2026-03-04T18:45:00'),
    isLiked: true
  },
  {
    id: 'p4',
    type: 'post',
    user: mockUsers[3],
    image: 'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=800',
    caption: 'Vintage gems from the 90s',
    likes: 678,
    comments: 23,
    timestamp: new Date('2026-03-04T14:20:00')
  }
];

// Mock Reels
export const mockReels: Reel[] = [
  {
    id: 'r1',
    type: 'reel',
    user: mockUsers[0],
    thumbnail: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600',
    video: '',
    caption: 'OOTD styling tips',
    likes: 4567,
    comments: 234,
    views: 123000,
    timestamp: new Date('2026-03-05T11:00:00')
  },
  {
    id: 'r2',
    type: 'reel',
    user: mockUsers[1],
    thumbnail: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600',
    video: '',
    caption: 'How to style oversized hoodies',
    likes: 3421,
    comments: 189,
    views: 89000,
    timestamp: new Date('2026-03-05T08:30:00')
  },
  {
    id: 'r3',
    type: 'reel',
    user: mockUsers[2],
    thumbnail: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600',
    video: '',
    caption: 'Capsule wardrobe basics',
    likes: 5678,
    comments: 312,
    views: 156000,
    timestamp: new Date('2026-03-04T16:00:00')
  },
  {
    id: 'r4',
    type: 'reel',
    user: mockUsers[3],
    thumbnail: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600',
    video: '',
    caption: 'Thrift haul & styling',
    likes: 2890,
    comments: 145,
    views: 67000,
    timestamp: new Date('2026-03-04T12:00:00')
  }
];

// Mock Products
export const mockProducts: Product[] = [
  {
    id: 'pr1',
    type: 'product',
    user: mockUsers[0],
    image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600',
    title: 'Minimalist Black Jacket',
    price: 89.99,
    category: 'Outerwear',
    condition: 'new',
    isShopItem: true,
    likes: 456
  },
  {
    id: 'pr2',
    type: 'product',
    user: mockUsers[1],
    image: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600',
    title: 'Vintage Denim Jacket',
    price: 65.00,
    category: 'Jackets',
    condition: 'good',
    isShopItem: false,
    likes: 234
  },
  {
    id: 'pr3',
    type: 'product',
    user: mockUsers[2],
    image: 'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=600',
    title: 'Designer White Sneakers',
    price: 129.99,
    category: 'Footwear',
    condition: 'new',
    isShopItem: true,
    likes: 789
  },
  {
    id: 'pr4',
    type: 'product',
    user: mockUsers[3],
    image: 'https://images.unsplash.com/photo-1585487000160-6ebcfceb0d03?w=600',
    title: 'Leather Crossbody Bag',
    price: 45.00,
    category: 'Accessories',
    condition: 'like-new',
    isShopItem: false,
    likes: 123
  }
];

// Mock Stories
export const mockStories = [
  { user: mockUsers[0], hasStory: true, viewed: false },
  { user: mockUsers[1], hasStory: true, viewed: true },
  { user: mockUsers[2], hasStory: true, viewed: false },
  { user: mockUsers[3], hasStory: true, viewed: false }
];

// Mock Conversations
export const mockConversations: Conversation[] = [
  {
    id: 'c1',
    user: mockUsers[1],
    lastMessage: {
      id: 'm1',
      senderId: mockUsers[1].id,
      text: 'Hey! Is this jacket still available?',
      timestamp: new Date('2026-03-05T10:45:00')
    },
    unread: 2,
    productContext: mockProducts[1]
  },
  {
    id: 'c2',
    user: mockUsers[2],
    lastMessage: {
      id: 'm2',
      senderId: 'current',
      text: 'Perfect, let me know when you ship it!',
      timestamp: new Date('2026-03-05T09:20:00')
    },
    unread: 0
  }
];

// Mock Exchanges
export const mockExchanges: Exchange[] = [
  {
    id: 'e1',
    withUser: mockUsers[1],
    myItems: [mockProducts[0]],
    theirItems: [mockProducts[1]],
    status: 'pending',
    timestamp: new Date('2026-03-04T15:30:00')
  },
  {
    id: 'e2',
    withUser: mockUsers[2],
    myItems: [mockProducts[2]],
    theirItems: [mockProducts[3]],
    status: 'accepted',
    timestamp: new Date('2026-03-03T11:00:00')
  }
];

// Mock Notifications
export const mockNotifications: Notification[] = [
  {
    id: 'n1',
    type: 'like',
    user: mockUsers[1],
    text: 'liked your post',
    timestamp: new Date('2026-03-05T11:30:00'),
    read: false,
    postImage: mockPosts[0].image
  },
  {
    id: 'n2',
    type: 'follow',
    user: mockUsers[2],
    text: 'started following you',
    timestamp: new Date('2026-03-05T10:15:00'),
    read: false
  },
  {
    id: 'n3',
    type: 'swap',
    user: mockUsers[1],
    text: 'sent you a swap proposal',
    timestamp: new Date('2026-03-05T09:45:00'),
    read: true,
    productImage: mockProducts[1].image
  },
  {
    id: 'n4',
    type: 'comment',
    user: mockUsers[3],
    text: 'commented on your post',
    timestamp: new Date('2026-03-04T18:30:00'),
    read: true,
    postImage: mockPosts[0].image
  }
];

// Helper function to generate more posts dynamically
export function generateMorePosts(startIndex: number, count: number): Post[] {
  const newPosts: Post[] = [];
  const captions = [
    'Living my best life ✨',
    'New day, new vibes',
    'Style is eternal',
    'Weekend mood',
    'Fashion forward',
    'Aesthetic goals',
    'Feeling this look',
    'Vintage finds',
    'Minimal everything',
    'Chasing dreams',
  ];

  const images = [
    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=800',
    'https://images.unsplash.com/photo-1523398002811-999ca8dec234?w=800',
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800',
    'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?w=800',
    'https://images.unsplash.com/photo-1445205170230-053b83016050?w=800',
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=800',
    'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=800',
  ];

  for (let i = 0; i < count; i++) {
    const index = startIndex + i;
    const user = mockUsers[index % mockUsers.length];
    const image = images[index % images.length];
    const caption = captions[index % captions.length];
    const hoursAgo = Math.floor(Math.random() * 48) + 1;

    newPosts.push({
      id: `p${index + 10}`,
      type: 'post',
      user,
      image,
      caption,
      likes: Math.floor(Math.random() * 5000) + 100,
      comments: Math.floor(Math.random() * 200) + 10,
      timestamp: new Date(Date.now() - hoursAgo * 60 * 60 * 1000),
      isLiked: false,
    });
  }

  return newPosts;
}

// Helper function to generate more reels dynamically
export function generateMoreReels(startIndex: number, count: number): Reel[] {
  const newReels: Reel[] = [];
  const captions = [
    'Quick style tips',
    'Daily outfit inspo',
    'Fashion transformation',
    'Get ready with me',
    'Styling hacks',
    'Trend alert',
    'Closet tour',
    'Thrift flip',
  ];

  const thumbnails = [
    'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600',
    'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600',
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600',
    'https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600',
    'https://images.unsplash.com/photo-1484327973588-c31f829103fe?w=600',
  ];

  for (let i = 0; i < count; i++) {
    const index = startIndex + i;
    const user = mockUsers[index % mockUsers.length];
    const thumbnail = thumbnails[index % thumbnails.length];
    const caption = captions[index % captions.length];
    const hoursAgo = Math.floor(Math.random() * 36) + 1;

    newReels.push({
      id: `r${index + 10}`,
      type: 'reel',
      user,
      thumbnail,
      video: '',
      caption,
      likes: Math.floor(Math.random() * 10000) + 500,
      comments: Math.floor(Math.random() * 500) + 50,
      views: Math.floor(Math.random() * 200000) + 10000,
      timestamp: new Date(Date.now() - hoursAgo * 60 * 60 * 1000),
    });
  }

  return newReels;
}

// Helper function to generate more products dynamically
export function generateMoreProducts(startIndex: number, count: number): Product[] {
  const newProducts: Product[] = [];
  const titles = [
    'Vintage Leather Jacket',
    'Designer Sunglasses',
    'Wool Blend Coat',
    'Canvas Tote Bag',
    'High-Top Sneakers',
    'Silk Scarf',
    'Denim Overalls',
    'Platform Boots',
    'Cashmere Sweater',
    'Chain Necklace',
  ];

  const categories = ['Outerwear', 'Accessories', 'Footwear', 'Tops', 'Bottoms', 'Jewelry'];
  const conditions: Array<'new' | 'like-new' | 'good' | 'fair'> = ['new', 'like-new', 'good', 'fair'];
  
  const images = [
    'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=600',
    'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=600',
    'https://images.unsplash.com/photo-1595777457583-95e059d581b8?w=600',
    'https://images.unsplash.com/photo-1585487000160-6ebcfceb0d03?w=600',
    'https://images.unsplash.com/photo-1560343090-f0409e92791a?w=600',
  ];

  for (let i = 0; i < count; i++) {
    const index = startIndex + i;
    const user = mockUsers[index % mockUsers.length];
    const image = images[index % images.length];
    const title = titles[index % titles.length];
    const category = categories[index % categories.length];
    const condition = conditions[index % conditions.length];
    const isShopItem = Math.random() > 0.5;

    newProducts.push({
      id: `pr${index + 10}`,
      type: 'product',
      user,
      image,
      title,
      price: Math.floor(Math.random() * 200) + 20,
      category,
      condition,
      isShopItem,
      likes: Math.floor(Math.random() * 1000) + 50,
    });
  }

  return newProducts;
}

// Algorithm for interleaved feed (2 posts -> 1 reel -> 1 shop item)
export function generateMixedFeed(page: number = 0, itemsPerPage: number = 12) {
  const feed: (Post | Reel | Product)[] = [];
  
  // Calculate how many of each type we need
  const totalItems = itemsPerPage;
  const postsNeeded = Math.ceil((totalItems / 4) * 2);
  const reelsNeeded = Math.ceil(totalItems / 4);
  const productsNeeded = Math.ceil(totalItems / 4);
  
  // Get base data and generate more if needed
  const startIndex = page * itemsPerPage;
  const allPosts = [...mockPosts, ...generateMorePosts(mockPosts.length, postsNeeded * 2)];
  const allReels = [...mockReels, ...generateMoreReels(mockReels.length, reelsNeeded * 2)];
  const allProducts = [...mockProducts, ...generateMoreProducts(mockProducts.length, productsNeeded * 2)];
  
  // Calculate offsets for this page
  const postOffset = Math.floor((startIndex / 4) * 2);
  const reelOffset = Math.floor(startIndex / 4);
  const productOffset = Math.floor(startIndex / 4);
  
  let postIndex = 0;
  let reelIndex = 0;
  let productIndex = 0;
  
  // Generate feed with 2:1:1 ratio
  while (feed.length < itemsPerPage) {
    // Add 2 posts
    for (let i = 0; i < 2 && feed.length < itemsPerPage; i++) {
      const actualIndex = postOffset + postIndex;
      if (actualIndex < allPosts.length) {
        feed.push(allPosts[actualIndex]);
      }
      postIndex++;
    }
    
    // Add 1 reel
    if (feed.length < itemsPerPage) {
      const actualIndex = reelOffset + reelIndex;
      if (actualIndex < allReels.length) {
        feed.push(allReels[actualIndex]);
      }
      reelIndex++;
    }
    
    // Add 1 shop item
    if (feed.length < itemsPerPage) {
      const actualIndex = productOffset + productIndex;
      if (actualIndex < allProducts.length) {
        feed.push(allProducts[actualIndex]);
      }
      productIndex++;
    }
  }
  
  return feed;
}

// Mock Comments
export const mockComments: { [postId: string]: Comment[] } = {
  'p1': [
    {
      id: 'c1',
      user: mockUsers[1],
      text: 'Love this look! 🔥',
      timestamp: new Date('2026-03-05T10:45:00'),
      likes: 23,
    },
    {
      id: 'c2',
      user: mockUsers[2],
      text: 'Where did you get this jacket?',
      timestamp: new Date('2026-03-05T11:00:00'),
      likes: 12,
      replies: [
        {
          id: 'c2r1',
          user: mockUsers[0],
          text: '@minimal.vibes from a local boutique in NYC!',
          timestamp: new Date('2026-03-05T11:15:00'),
          likes: 5,
        }
      ]
    },
    {
      id: 'c3',
      user: mockUsers[5],
      text: 'Absolutely stunning! 🖤',
      timestamp: new Date('2026-03-05T12:00:00'),
      likes: 8,
    },
  ],
  'p2': [
    {
      id: 'c4',
      user: mockUsers[3],
      text: 'Streetwear vibes on point!',
      timestamp: new Date('2026-03-05T09:30:00'),
      likes: 15,
    }
  ],
  'p3': [
    {
      id: 'c5',
      user: mockUsers[0],
      text: 'Minimalism at its finest ✨',
      timestamp: new Date('2026-03-04T19:00:00'),
      likes: 34,
    },
    {
      id: 'c6',
      user: mockUsers[4],
      text: 'This is perfect inspiration for my next shoot!',
      timestamp: new Date('2026-03-04T20:15:00'),
      likes: 18,
    }
  ]
};

// Mock suggested users to follow
export const suggestedUsers: User[] = [
  {
    id: '9',
    username: 'modernista',
    displayName: 'Maya Chen',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400',
    bio: 'Modern Fashion | Seoul',
    followers: 45200,
    following: 890,
    isVerified: true,
  },
  {
    id: '10',
    username: 'vintagehunter',
    displayName: 'Lucas Bennett',
    avatar: 'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?w=400',
    bio: 'Vintage Finds | Portland',
    followers: 12300,
    following: 450,
  },
  {
    id: '11',
    username: 'style.curator',
    displayName: 'Aria Kim',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400',
    bio: 'Style Curator | Fashion Blogger',
    followers: 67800,
    following: 320,
    isVerified: true,
  },
];

// Generate mock comments for any post
export function generateMockComments(postId: string, count: number = 3): Comment[] {
  const comments: Comment[] = [];
  const commentTexts = [
    'Love this! 😍',
    'So amazing!',
    'Need this in my life',
    'Stunning!',
    'Where can I get this?',
    'Perfect style 🔥',
    'Absolutely gorgeous',
    'This is everything!',
  ];

  for (let i = 0; i < count; i++) {
    const randomUser = mockUsers[Math.floor(Math.random() * mockUsers.length)];
    const randomText = commentTexts[Math.floor(Math.random() * commentTexts.length)];
    
    comments.push({
      id: `c-${postId}-${i}`,
      user: randomUser,
      text: randomText,
      timestamp: new Date(Date.now() - Math.random() * 86400000),
      likes: Math.floor(Math.random() * 50),
    });
  }

  return comments;
}
