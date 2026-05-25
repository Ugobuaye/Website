/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BraidService, AddonService } from './types';

export const SERVICES: BraidService[] = [
  {
    id: 'knotless-braids',
    name: 'KNOTLESS BRAIDS',
    price: 75,
    description: 'Extra-long premium knotless box braids with curled endings, styled in an elegant half-up ponytail. Sleek, light-weight, and durable styling.',
    category: 'braids',
    image: '/src/assets/images/braid_knotless_1779742119969.png'
  },
  {
    id: 'boho-braids',
    name: 'BOHO BRAIDS',
    price: 75,
    description: 'Boho curly braids braids style with fine ginger and brown highlights, beautiful rich wavy curls, and neat square parts. Voluminous bohemian finish.',
    category: 'braids',
    image: '/src/assets/images/braid_boho_1779742138693.png'
  },
  {
    id: 'french-curls',
    name: 'FRENCH CURLS',
    price: 80,
    description: 'Waist-length braids cascading into gorgeous, glossy French spiral curls at the ends. Coffee-highlighted bouncy gloss texture.',
    category: 'braids',
    image: '/src/assets/images/braid_french_curls_1779742155808.png'
  },
  {
    id: 'mini-twist',
    name: 'MINI TWIST',
    price: 60,
    description: 'Highly detailed, lightweight and neat micro twists using fine hair sections. Perfect for long-term protective styling.',
    category: 'braids',
    image: '/src/assets/images/braid_knotless_1779742119969.png' // fallback
  },
  {
    id: 'natural-twist',
    name: 'NATURAL HAIR TWIST',
    price: 30,
    description: 'Two-strand twist styling done beautifully using your natural hair. Gentle, defining, and organic locks styling.',
    category: 'braids',
    image: '/src/assets/images/braid_boho_1779742138693.png' // fallback
  },
  {
    id: 'cornrows-no-ext',
    name: 'CORNROWS (NO EXTENSION)',
    price: 25,
    description: 'Spiral-patterned geometric feed-in cornrows. Clean, neat scalp parts with high-definition styling.',
    category: 'braids',
    image: '/src/assets/images/braid_cornrows_1779742170714.png'
  },
  {
    id: 'twist-braids',
    name: 'TWIST BRAIDS',
    price: 70,
    description: 'Two-strand twist braids using premium hair extensions. Stylish, textured, and very comfortable.',
    category: 'braids',
    image: '/src/assets/images/braid_french_curls_1779742155808.png' // fallback
  },
  {
    id: 'sew-in',
    name: 'BRAID/CORNROWS SEW IN',
    price: 85,
    description: 'Superior base braiding with flawless human or synthetic hair weave installation. Very secure and flat.',
    category: 'braids',
    image: '/src/assets/images/braid_cornrows_1779742170714.png' // fallback
  },
  {
    id: 'crochet-hair',
    name: 'CROCHET HAIR',
    price: 50,
    description: 'Time-efficient, protective crochet install. Hair is looped through a soft cornrow pattern for immediate volume.',
    category: 'braids',
    image: '/src/assets/images/braid_knotless_1779742119969.png' // fallback
  },
  {
    id: 'melon-braids',
    name: 'MELON BRAIDS',
    price: 75,
    description: 'Chic specialty signature braids with clean symmetric grids. Highly customized look by client volume requirement.',
    category: 'braids',
    image: '/src/assets/images/braid_boho_1779742138693.png' // fallback
  },
  {
    id: 'kinky-twist',
    name: 'KINKY TWIST',
    price: 65,
    description: 'Beautiful, textured authentic twists using specialized afro-kinky braiding extensions. Naturally blending.',
    category: 'braids',
    image: '/src/assets/images/braid_french_curls_1779742155808.png' // fallback
  }
];

export const ADDONS: AddonService[] = [
  {
    id: 'extra-length',
    name: 'EXTRA LENGTH BELOW BRA',
    price: 10,
    description: 'Add this for extensions running past mid-back or bra strap level'
  },
  {
    id: 'size-below-med',
    name: 'SIZE BELOW MEDIUM',
    price: 10,
    description: 'Fine or thin braid parted sectioning for extra fullness'
  },
  {
    id: 'size-above-med',
    name: 'SIZE ABOVE MEDIUM',
    price: 8,
    description: 'Jumbo or chunky braids sectioning for speed and lighter volume'
  },
  {
    id: 'home-service',
    name: 'HOME SERVICE',
    price: 30,
    description: 'Ugobuaye travels across Cheshire, Manchester, Chester, Liverpool, Crewe, Nantwich & Warrington'
  }
];

export const GALLERY = [
  {
    title: 'Knotless Box Braids',
    src: '/src/assets/images/braid_knotless_1779742119969.png',
    description: 'Knotless box braids with curled ends styled in a high half-up ponytail. Extra-long, sleek protective braiding.'
  },
  {
    title: 'Boho Curly Braids',
    src: '/src/assets/images/braid_boho_1779742138693.png',
    description: 'Rich brown & ginger highlighted multi-strand curls with neat square parts.'
  },
  {
    title: 'French Curl Braids',
    src: '/src/assets/images/braid_french_curls_1779742155808.png',
    description: 'Elegant waist-length braids with bouncy spiral French curled ends. Warm coffee highlights.'
  },
  {
    title: 'Spiral Geometric Cornrows',
    src: '/src/assets/images/braid_cornrows_1779742170714.png',
    description: 'Spiral-patterned intricate geometric cornrow crown without extensions.'
  }
];
