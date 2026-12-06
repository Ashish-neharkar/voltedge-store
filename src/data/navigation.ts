export interface SubMenuItem {
  label: string;
  href: string;
  tag?: string;
}

export interface NavCategory {
  id: string;
  title: string;
  href: string;
  columns: {
    heading: string;
    items: SubMenuItem[];
  }[];
  featured: {
    title: string;
    subtitle: string;
    badge: string;
    href: string;
  };
}

export const ELECTRONICS_NAV: NavCategory[] = [
  {
    id: 'laptops',
    title: 'Laptops',
    href: '/category/laptops',
    columns: [
      {
        heading: 'Laptops',
        items: [
          { label: 'Ultrabooks & Thin Laptops', href: '/search?category=ultrabooks' },
          { label: 'Gaming Laptops', href: '/search?category=gaming-laptops', tag: 'Hot' },
          { label: 'Business & Workstations', href: '/search?category=workstations' },
          { label: '2-in-1 Convertibles', href: '/search?category=2-in-1' },
        ],
      },
      {
        heading: 'Monitors & Accessories',
        items: [
          { label: '4K & OLED Monitors', href: '/search?category=monitors' },
          { label: 'Desktops & Mini PCs', href: '/search?category=desktops' },
          { label: 'Keyboards & Mice', href: '/search?category=peripherals' },
          { label: 'Docks & External SSDs', href: '/search?category=storage' },
        ],
      },
    ],
    featured: {
      title: 'Pro Series Laptops',
      subtitle: 'High-performance laptops for work, study, and creative projects.',
      badge: 'NEW ARRIVALS',
      href: '/search?q=laptop',
    },
  },
  {
    id: 'mobiles',
    title: 'Mobiles',
    href: '/category/mobiles',
    columns: [
      {
        heading: 'Smartphones',
        items: [
          { label: 'Flagship Smartphones', href: '/search?category=flagship-phones' },
          { label: 'Foldable & Flip Phones', href: '/search?category=foldables', tag: 'New' },
          { label: 'Camera Phones', href: '/search?category=camera-phones' },
          { label: '5G Mid-Range Phones', href: '/search?category=midrange-phones' },
        ],
      },
      {
        heading: 'Wearables & Charging',
        items: [
          { label: 'Smartwatches & Fitness Bands', href: '/search?category=smartwatches' },
          { label: 'Smart Rings', href: '/search?category=smart-rings' },
          { label: 'Fast GaN Chargers', href: '/search?category=chargers' },
          { label: 'Wireless Power Banks', href: '/search?category=power-banks' },
        ],
      },
    ],
    featured: {
      title: 'Latest 5G Flagships',
      subtitle: 'Unlocked smartphones with pro cameras and all-day battery.',
      badge: 'FEATURED',
      href: '/search?q=smartphone',
    },
  },
  {
    id: 'audio',
    title: 'Audio',
    href: '/category/audio',
    columns: [
      {
        heading: 'Headphones & Earbuds',
        items: [
          { label: 'Noise Cancelling Headphones', href: '/search?category=anc-headphones' },
          { label: 'True Wireless Earbuds', href: '/search?category=earbuds' },
          { label: 'Sports & Open-Ear Audio', href: '/search?category=sports-audio' },
          { label: 'Studio Headphones & DACs', href: '/search?category=studio-audio' },
        ],
      },
      {
        heading: 'TV & Home Audio',
        items: [
          { label: 'OLED & QLED Smart TVs', href: '/search?category=tvs' },
          { label: 'Dolby Atmos Soundbars', href: '/search?category=soundbars' },
          { label: '4K Home Projectors', href: '/search?category=projectors' },
          { label: 'Bluetooth Party Speakers', href: '/search?category=speakers' },
        ],
      },
    ],
    featured: {
      title: 'Home Cinema & Sound',
      subtitle: 'Upgrade your living room with 4K TVs and surround soundbars.',
      badge: 'SAVE UP TO 20%',
      href: '/search?q=headphones',
    },
  },
  {
    id: 'gaming',
    title: 'Gaming',
    href: '/category/gaming',
    columns: [
      {
        heading: 'Consoles & Handhelds',
        items: [
          { label: 'Gaming Consoles', href: '/search?category=consoles' },
          { label: 'Portable Gaming Handhelds', href: '/search?category=handhelds', tag: 'Popular' },
          { label: 'VR & Mixed Reality Headsets', href: '/search?category=vr' },
        ],
      },
      {
        heading: 'PC Parts & Gear',
        items: [
          { label: 'Graphics Cards (GPUs)', href: '/search?category=gpus' },
          { label: 'NVMe SSD Storage', href: '/search?category=ssds' },
          { label: 'Controllers & Gaming Headsets', href: '/search?category=controllers' },
        ],
      },
    ],
    featured: {
      title: 'Next-Gen Console Bundles',
      subtitle: 'Consoles, extra controllers, and high-refresh monitors in stock.',
      badge: 'IN STOCK',
      href: '/search?q=gaming',
    },
  },
  {
    id: 'smarthome',
    title: 'Smart Home',
    href: '/category/smarthome',
    columns: [
      {
        heading: 'Cameras & Drones',
        items: [
          { label: 'Mirrorless Digital Cameras', href: '/search?category=mirrorless' },
          { label: 'Action & 360 Cameras', href: '/search?category=action-cams' },
          { label: '4K Camera Drones', href: '/search?category=drones' },
          { label: 'Car Dashcams', href: '/search?category=dashcams' },
        ],
      },
      {
        heading: 'Connected Home',
        items: [
          { label: 'Smart Lighting & Plugs', href: '/search?category=smart-lighting' },
          { label: 'Security Cameras & Doorbells', href: '/search?category=security-cams' },
          { label: 'Robot Vacuums & Air Purifiers', href: '/search?category=appliances' },
        ],
      },
    ],
    featured: {
      title: 'Smart Home Essentials',
      subtitle: 'Security cameras, smart lighting, and automated home appliances.',
      badge: 'TOP PICKS',
      href: '/search?q=smart+home',
    },
  },
];