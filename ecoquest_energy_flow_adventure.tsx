import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  Users, Crown, Play, Pause, SkipForward, RotateCcw, Copy, Check,
  Volume2, VolumeX, BookOpen, Trophy, BarChart3, Download, X,
  Sparkles, ArrowRight, Clock, Shield, AlertCircle, CheckCircle2,
  XCircle, Compass, GraduationCap, Gamepad2, RefreshCw, LogOut
} from 'lucide-react';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, onSnapshot } from 'firebase/firestore';

// ============================================================================
// 1. CONSTANTS & GAME BOARD SPECIFICATION
// ============================================================================

const SPECIAL_TILES = {
  1: { type: 'start', label: 'START', color: '#1B5E20', bevel: '#0F3D13', desc: 'Starting point of your rainforest energy adventure!' },
  50: { type: 'finish', label: 'FINISH', color: '#1B5E20', bevel: '#0F3D13', desc: 'Finish line! Reach here to lock in your completion time.' },
  // Eco Mission (+100)
  4: { type: 'eco', label: 'Eco', color: '#40C057', bevel: '#2B8A3E', bonus: 100, desc: 'Eco Mission: +100 bonus points!' },
  9: { type: 'eco', label: 'Eco', color: '#40C057', bevel: '#2B8A3E', bonus: 100, desc: 'Eco Mission: +100 bonus points!' },
  14: { type: 'eco', label: 'Eco', color: '#40C057', bevel: '#2B8A3E', bonus: 100, desc: 'Eco Mission: +100 bonus points!' },
  19: { type: 'eco', label: 'Eco', color: '#40C057', bevel: '#2B8A3E', bonus: 100, desc: 'Eco Mission: +100 bonus points!' },
  24: { type: 'eco', label: 'Eco', color: '#40C057', bevel: '#2B8A3E', bonus: 100, desc: 'Eco Mission: +100 bonus points!' },
  29: { type: 'eco', label: 'Eco', color: '#40C057', bevel: '#2B8A3E', bonus: 100, desc: 'Eco Mission: +100 bonus points!' },
  34: { type: 'eco', label: 'Eco', color: '#40C057', bevel: '#2B8A3E', bonus: 100, desc: 'Eco Mission: +100 bonus points!' },
  39: { type: 'eco', label: 'Eco', color: '#40C057', bevel: '#2B8A3E', bonus: 100, desc: 'Eco Mission: +100 bonus points!' },
  44: { type: 'eco', label: 'Eco', color: '#40C057', bevel: '#2B8A3E', bonus: 100, desc: 'Eco Mission: +100 bonus points!' },
  49: { type: 'eco', label: 'Eco', color: '#40C057', bevel: '#2B8A3E', bonus: 100, desc: 'Eco Mission: +100 bonus points!' },
  // Bonus (+150)
  3: { type: 'bonus', label: 'Bonus', color: '#F59F00', bevel: '#C67B00', bonus: 150, desc: 'Sunburst Bonus: +150 bonus points!' },
  10: { type: 'bonus', label: 'Bonus', color: '#F59F00', bevel: '#C67B00', bonus: 150, desc: 'Sunburst Bonus: +150 bonus points!' },
  17: { type: 'bonus', label: 'Bonus', color: '#F59F00', bevel: '#C67B00', bonus: 150, desc: 'Sunburst Bonus: +150 bonus points!' },
  31: { type: 'bonus', label: 'Bonus', color: '#F59F00', bevel: '#C67B00', bonus: 150, desc: 'Sunburst Bonus: +150 bonus points!' },
  38: { type: 'bonus', label: 'Bonus', color: '#F59F00', bevel: '#C67B00', bonus: 150, desc: 'Sunburst Bonus: +150 bonus points!' },
  45: { type: 'bonus', label: 'Bonus', color: '#F59F00', bevel: '#C67B00', bonus: 150, desc: 'Sunburst Bonus: +150 bonus points!' },
  // Challenge (+200)
  18: { type: 'challenge', label: 'Chall.', color: '#15AABF', bevel: '#0B7285', bonus: 200, desc: 'Ecosystem Challenge: +200 bonus points!' },
  27: { type: 'challenge', label: 'Chall.', color: '#15AABF', bevel: '#0B7285', bonus: 200, desc: 'Ecosystem Challenge: +200 bonus points!' },
  36: { type: 'challenge', label: 'Chall.', color: '#15AABF', bevel: '#0B7285', bonus: 200, desc: 'Ecosystem Challenge: +200 bonus points!' },
  // Bus (Extra Turn)
  2: { type: 'bus', label: 'Bus', color: '#7950F2', bevel: '#5F3DC4', extraTurn: true, desc: 'Eco-Bus Express: Extra Turn!' },
  6: { type: 'bus', label: 'Bus', color: '#7950F2', bevel: '#5F3DC4', extraTurn: true, desc: 'Eco-Bus Express: Extra Turn!' },
  22: { type: 'bus', label: 'Bus', color: '#7950F2', bevel: '#5F3DC4', extraTurn: true, desc: 'Eco-Bus Express: Extra Turn!' },
  26: { type: 'bus', label: 'Bus', color: '#7950F2', bevel: '#5F3DC4', extraTurn: true, desc: 'Eco-Bus Express: Extra Turn!' },
  30: { type: 'bus', label: 'Bus', color: '#7950F2', bevel: '#5F3DC4', extraTurn: true, desc: 'Eco-Bus Express: Extra Turn!' },
  42: { type: 'bus', label: 'Bus', color: '#7950F2', bevel: '#5F3DC4', extraTurn: true, desc: 'Eco-Bus Express: Extra Turn!' },
  46: { type: 'bus', label: 'Bus', color: '#7950F2', bevel: '#5F3DC4', extraTurn: true, desc: 'Eco-Bus Express: Extra Turn!' },
};

const LADDERS = [
  { from: 3, to: 22, name: 'Canopy Ladder' },
  { from: 8, to: 33, name: 'Giant Vine Ladder' },
  { from: 12, to: 31, name: 'Bamboo Ladder' },
  { from: 21, to: 42, name: 'Summit Ladder' },
];

const SNAKES = [
  { from: 45, to: 24, name: 'Coral Pink Snake', body: '#D81B60', spots: '#F48FB1', curve: 28 },
  { from: 34, to: 17, name: 'Golden Yellow Python', body: '#C09F18', spots: '#FDE047', curve: -32 },
  { from: 27, to: 9, name: 'Copper Orange Viper', body: '#D95D1E', spots: '#FDBA74', curve: 34 },
  { from: 49, to: 31, name: 'Orchid Purple Boa', body: '#7950F2', spots: '#D0BFFF', curve: -26 },
];

// Build exact 5x10 serpentine grid (Row 5 top -> Row 1 bottom)
const BOARD_ROWS = [
  [41, 42, 43, 44, 45, 46, 47, 48, 49, 50],
  [40, 39, 38, 37, 36, 35, 34, 33, 32, 31],
  [21, 22, 23, 24, 25, 26, 27, 28, 29, 30],
  [20, 19, 18, 17, 16, 15, 14, 13, 12, 11],
  [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
];

// Helper to get center coordinates in SVG viewBox (0..1000 x 0..500)
const getTileCenter = (tileNum) => {
  for (let r = 0; r < 5; r++) {
    const c = BOARD_ROWS[r].indexOf(tileNum);
    if (c !== -1) {
      return { x: c * 100 + 50, y: r * 100 + 50 };
    }
  }
  return { x: 50, y: 450 };
};

// ============================================================================
// 2. AVATAR STUDIO OPTIONS & CUSTOM SVG GENERATOR
// ============================================================================

const SPECIES_LIST = [
  { id: 'tiger', name: 'Malayan Tiger', defaultColor: '#F59E0B' },
  { id: 'kancil', name: 'Mouse Deer (Kancil)', defaultColor: '#B45309' },
  { id: 'panda', name: 'Giant Panda', defaultColor: '#F8FAFC' },
  { id: 'orangutan', name: 'Orangutan', defaultColor: '#EA580C' },
  { id: 'sunbear', name: 'Sun Bear', defaultColor: '#334155' },
  { id: 'fox', name: 'Jungle Fox', defaultColor: '#DC2626' },
  { id: 'rabbit', name: 'Forest Rabbit', defaultColor: '#E2E8F0' },
  { id: 'leopard', name: 'Leopard Cat', defaultColor: '#D97706' },
];

const FUR_COLORS = [
  { id: 'amber', hex: '#F59E0B', name: 'Amber' },
  { id: 'orange', hex: '#EA580C', name: 'Tangerine' },
  { id: 'brown', hex: '#92400E', name: 'Chestnut' },
  { id: 'slate', hex: '#334155', name: 'Obsidian' },
  { id: 'cream', hex: '#FEF3C7', name: 'Cream' },
  { id: 'snow', hex: '#F8FAFC', name: 'Snow' },
  { id: 'crimson', hex: '#DC2626', name: 'Ruby' },
  { id: 'emerald', hex: '#10B981', name: 'Moss' },
];

const HATS = [
  { id: 'none', name: 'None' },
  { id: 'safari', name: 'Safari Hat' },
  { id: 'sprout', name: 'Sprout Leaf' },
  { id: 'hibiscus', name: 'Hibiscus Flower' },
  { id: 'crown', name: 'Gold Crown' },
];

const EYEWEAR = [
  { id: 'none', name: 'None' },
  { id: 'goggles', name: 'Lab Goggles' },
  { id: 'shades', name: 'Cool Shades' },
  { id: 'specs', name: 'Scholar Specs' },
];

const OUTFITS = [
  { id: 'natural', name: 'Natural' },
  { id: 'scarf', name: 'Red Scarf' },
  { id: 'labcoat', name: 'Science Coat' },
  { id: 'pack', name: 'Explorer Pack' },
];

const AnimalAvatar = ({ config = {}, size = 64, className = '' }) => {
  const {
    species = 'tiger',
    color = '#F59E0B',
    hat = 'none',
    eyewear = 'none',
    outfit = 'natural',
  } = config;

  const isDark = color === '#334155' || color === '#92400E' || color === '#DC2626';
  const eyeColor = isDark ? '#F8FAFC' : '#1E293B';

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className={className}>
      {/* Background badge */}
      <circle cx="50" cy="54" r="40" fill="#E6F4EA" stroke="#1B5E20" strokeWidth="3" />

      {/* Explorer pack behind */}
      {outfit === 'pack' && (
        <g>
          <rect x="18" y="64" width="16" height="22" rx="5" fill="#7C2D12" />
          <rect x="66" y="64" width="16" height="22" rx="5" fill="#7C2D12" />
        </g>
      )}

      {/* Ears by species */}
      {species === 'rabbit' ? (
        <g>
          <ellipse cx="36" cy="24" rx="7" ry="18" fill={color} stroke="#1E293B" strokeWidth="2.5" transform="rotate(-10 36 24)" />
          <ellipse cx="36" cy="25" rx="3.5" ry="12" fill="#FDA4AF" transform="rotate(-10 36 25)" />
          <ellipse cx="64" cy="24" rx="7" ry="18" fill={color} stroke="#1E293B" strokeWidth="2.5" transform="rotate(10 64 24)" />
          <ellipse cx="64" cy="25" rx="3.5" ry="12" fill="#FDA4AF" transform="rotate(10 64 25)" />
        </g>
      ) : species === 'fox' || species === 'kancil' ? (
        <g>
          <polygon points="24,42 30,16 44,34" fill={color} stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="28,39 32,23 40,34" fill="#FDE68A" />
          <polygon points="76,42 70,16 56,34" fill={color} stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="72,39 68,23 60,34" fill="#FDE68A" />
        </g>
      ) : (
        <g>
          <circle cx="30" cy="30" r="10" fill={species === 'panda' ? '#1E293B' : color} stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="30" cy="30" r="5" fill={species === 'sunbear' ? '#FBBF24' : '#FDA4AF'} opacity="0.7" />
          <circle cx="70" cy="30" r="10" fill={species === 'panda' ? '#1E293B' : color} stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="70" cy="30" r="5" fill={species === 'sunbear' ? '#FBBF24' : '#FDA4AF'} opacity="0.7" />
        </g>
      )}

      {/* Body / Outfit */}
      <ellipse cx="50" cy="82" rx="22" ry="14" fill={outfit === 'labcoat' ? '#FFFFFF' : color} stroke="#1E293B" strokeWidth="2.5" />
      {outfit === 'labcoat' && (
        <g>
          <path d="M40 70 L50 86 L60 70" fill="#38BDF8" stroke="#1E293B" strokeWidth="2" />
          <line x1="50" y1="86" x2="50" y2="95" stroke="#1E293B" strokeWidth="2" />
        </g>
      )}
      {outfit === 'scarf' && (
        <g>
          <path d="M30 68 Q50 78 70 68 L68 76 Q50 86 32 76 Z" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
          <rect x="56" y="72" width="8" height="16" rx="3" fill="#EF4444" stroke="#991B1B" strokeWidth="2" />
        </g>
      )}

      {/* Head */}
      <ellipse cx="50" cy="50" rx="26" ry="22" fill={color} stroke="#1E293B" strokeWidth="2.5" />

      {/* Species markings */}
      {species === 'tiger' && (
        <g stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round">
          <line x1="50" y1="30" x2="50" y2="38" />
          <line x1="43" y1="31" x2="45" y2="37" />
          <line x1="57" y1="31" x2="55" y2="37" />
          <line x1="26" y1="48" x2="32" y2="49" />
          <line x1="74" y1="48" x2="68" y2="49" />
        </g>
      )}
      {species === 'panda' && (
        <g fill="#1E293B">
          <ellipse cx="39" cy="48" rx="6" ry="7" transform="rotate(-15 39 48)" />
          <ellipse cx="61" cy="48" rx="6" ry="7" transform="rotate(15 61 48)" />
        </g>
      )}
      {species === 'leopard' && (
        <g fill="#78350F" opacity="0.75">
          <circle cx="38" cy="36" r="2.2" />
          <circle cx="62" cy="36" r="2.2" />
          <circle cx="50" cy="34" r="2" />
        </g>
      )}
      {species === 'sunbear' && (
        <path d="M40 77 Q50 86 60 77" fill="none" stroke="#FBBF24" strokeWidth="4" strokeLinecap="round" />
      )}

      {/* Muzzle */}
      <ellipse cx="50" cy="56" rx="11" ry="8" fill={species === 'orangutan' ? '#FED7AA' : '#FFFBEB'} />
      <ellipse cx="50" cy="53" rx="4" ry="2.8" fill="#1E293B" />
      <path d="M46 58 Q50 62 54 58" fill="none" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />

      {/* Eyes */}
      <circle cx="40" cy="47" r="3.5" fill={species === 'panda' ? '#FFFFFF' : eyeColor} />
      <circle cx="60" cy="47" r="3.5" fill={species === 'panda' ? '#FFFFFF' : eyeColor} />
      <circle cx="41" cy="46" r="1.2" fill="#FFFFFF" />
      <circle cx="61" cy="46" r="1.2" fill="#FFFFFF" />

      {/* Rosy cheeks */}
      <circle cx="33" cy="55" r="3.5" fill="#FDA4AF" opacity="0.55" />
      <circle cx="67" cy="55" r="3.5" fill="#FDA4AF" opacity="0.55" />

      {/* Eyewear */}
      {eyewear === 'goggles' && (
        <g>
          <rect x="31" y="41" width="16" height="12" rx="4" fill="#38BDF8" fillOpacity="0.45" stroke="#0F172A" strokeWidth="2.5" />
          <rect x="53" y="41" width="16" height="12" rx="4" fill="#38BDF8" fillOpacity="0.45" stroke="#0F172A" strokeWidth="2.5" />
          <line x1="47" y1="47" x2="53" y2="47" stroke="#0F172A" strokeWidth="2.5" />
        </g>
      )}
      {eyewear === 'shades' && (
        <g>
          <path d="M30 43 L48 43 L46 52 L32 52 Z" fill="#0F172A" />
          <path d="M52 43 L70 43 L68 52 L54 52 Z" fill="#0F172A" />
          <line x1="48" y1="45" x2="52" y2="45" stroke="#0F172A" strokeWidth="2.5" />
          <line x1="34" y1="45" x2="39" y2="50" stroke="#FFFFFF" strokeWidth="1.5" opacity="0.6" />
        </g>
      )}
      {eyewear === 'specs' && (
        <g fill="none" stroke="#B45309" strokeWidth="2.2">
          <circle cx="40" cy="47" r="7" />
          <circle cx="60" cy="47" r="7" />
          <line x1="47" y1="47" x2="53" y2="47" />
        </g>
      )}

      {/* Hats */}
      {hat === 'safari' && (
        <g>
          <ellipse cx="50" cy="30" rx="26" ry="6" fill="#D97706" stroke="#78350F" strokeWidth="2" />
          <path d="M34 29 Q34 14 50 14 Q66 14 66 29 Z" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
          <rect x="34" y="24" width="32" height="4" fill="#78350F" />
        </g>
      )}
      {hat === 'sprout' && (
        <g>
          <path d="M50 28 Q50 18 50 14" stroke="#15803D" strokeWidth="3" fill="none" />
          <ellipse cx="42" cy="14" rx="8" ry="4.5" fill="#4ADE80" stroke="#15803D" strokeWidth="2" transform="rotate(-20 42 14)" />
          <ellipse cx="58" cy="14" rx="8" ry="4.5" fill="#4ADE80" stroke="#15803D" strokeWidth="2" transform="rotate(20 58 14)" />
        </g>
      )}
      {hat === 'hibiscus' && (
        <g transform="translate(62, 26)">
          <circle cx="0" cy="-6" r="5" fill="#EF4444" />
          <circle cx="6" cy="-1" r="5" fill="#EF4444" />
          <circle cx="4" cy="6" r="5" fill="#EF4444" />
          <circle cx="-4" cy="6" r="5" fill="#EF4444" />
          <circle cx="-6" cy="-1" r="5" fill="#EF4444" />
          <circle cx="0" cy="0" r="3.5" fill="#FDE047" />
        </g>
      )}
      {hat === 'crown' && (
        <g>
          <polygon points="34,30 34,15 43,23 50,12 57,23 66,15 66,30" fill="#FACC15" stroke="#A16207" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="50" cy="24" r="2.2" fill="#EF4444" />
        </g>
      )}
    </svg>
  );
};

// ============================================================================
// 3. 32 FORM 2 KSSM SCIENCE (CHAPTER 2) MCQs
// ============================================================================

const QUESTION_BANK = [
  { id: 1, topic: 'Sunlight & Energy', difficulty: 'Easy', q: 'What is the main source of energy in all ecosystems?', options: ['Water', 'Sunlight', 'Oxygen', 'Soil'], answer: 1, exp: 'Sunlight is the primary source of energy. Green plants capture light energy during photosynthesis and convert it into chemical energy.' },
  { id: 2, topic: 'Producers', difficulty: 'Easy', q: 'Which organism is a producer in a paddy field ecosystem?', options: ['Grasshopper', 'Paddy plant', 'Frog', 'Snake'], answer: 1, exp: 'Paddy plants are producers because they carry out photosynthesis to make their own food using sunlight, water, and carbon dioxide.' },
  { id: 3, topic: 'Producers', difficulty: 'Medium', q: 'During photosynthesis, plants convert light energy into what form of energy?', options: ['Heat energy', 'Chemical energy', 'Sound energy', 'Kinetic energy'], answer: 1, exp: 'Plants store captured solar energy as chemical energy in glucose molecules.' },
  { id: 4, topic: 'Producers', difficulty: 'Easy', q: 'Which pigment enables green plants to absorb sunlight?', options: ['Haemoglobin', 'Chlorophyll', 'Melanin', 'Keratin'], answer: 1, exp: 'Chlorophyll found in chloroplasts absorbs sunlight to drive photosynthesis.' },
  { id: 5, topic: 'Consumers', difficulty: 'Easy', q: 'A grasshopper that eats paddy leaves is classified as a:', options: ['Producer', 'Primary consumer', 'Secondary consumer', 'Decomposer'], answer: 1, exp: 'Primary consumers are herbivores or omnivores that feed directly on producers.' },
  { id: 6, topic: 'Consumers', difficulty: 'Medium', q: 'In the food chain Grass → Rabbit → Eagle, what is the trophic role of the eagle?', options: ['Producer', 'Primary consumer', 'Secondary consumer', 'Tertiary consumer'], answer: 2, exp: 'Grass is the producer, rabbit is the primary consumer, and eagle eats the rabbit making it a secondary consumer.' },
  { id: 7, topic: 'Consumers', difficulty: 'Medium', q: 'Which organism is most likely a tertiary consumer in a pond ecosystem?', options: ['Algae', 'Tadpole', 'Small fish', 'Kingfisher bird'], answer: 3, exp: 'Algae (producer) → Tadpole (primary) → Small fish (secondary) → Kingfisher (tertiary consumer).' },
  { id: 8, topic: 'Herbivores', difficulty: 'Easy', q: 'Which of the following animals is a herbivore?', options: ['Malayan tiger', 'Mouse deer (Kancil)', 'Python', 'Eagle'], answer: 1, exp: 'Herbivores eat only plants. The mouse deer (kancil) feeds on leaves, shoots, and fallen fruits.' },
  { id: 9, topic: 'Herbivores', difficulty: 'Easy', q: 'Why do herbivores have flat, broad molar teeth?', options: ['To tear flesh', 'To grind tough plant fibres', 'To catch prey', 'To break bones'], answer: 1, exp: 'Flat molars help herbivores efficiently crush and grind cellulose-rich plant material.' },
  { id: 10, topic: 'Carnivores', difficulty: 'Easy', q: 'Which of the following animals is a carnivore?', options: ['Cow', 'Caterpillar', 'Hornbill', 'Cobra'], answer: 3, exp: 'Carnivores feed exclusively on other animals. Cobras hunt rodents, frogs, and small animals.' },
  { id: 11, topic: 'Carnivores', difficulty: 'Medium', q: 'A predator-prey relationship between owls and rats is an example of:', options: ['Photosynthesis', 'Biological control', 'Decomposers at work', 'Mutualism'], answer: 1, exp: 'Farmers use owls in oil palm plantations to naturally control rat populations without harmful chemical pesticides.' },
  { id: 12, topic: 'Omnivores', difficulty: 'Easy', q: 'An organism that eats both plants and animals is called an:', options: ['Herbivore', 'Carnivore', 'Omnivore', 'Decomposer'], answer: 2, exp: 'Omnivores consume both plant matter and animal matter (e.g., humans, chickens, monkeys, sun bears).' },
  { id: 13, topic: 'Omnivores', difficulty: 'Easy', q: 'Which Malaysian rainforest animal is an omnivore?', options: ['Sun bear', 'Sambar deer', 'King cobra', 'Green leafhopper'], answer: 0, exp: 'Sun bears eat honey, fruits, and plant shoots as well as insects like termites and beetles.' },
  { id: 14, topic: 'Decomposers', difficulty: 'Easy', q: 'Which pair consists solely of decomposers?', options: ['Grass and fern', 'Bacteria and fungi', 'Rabbit and snake', 'Ant and grasshopper'], answer: 1, exp: 'Bacteria and fungi break down dead organisms and organic waste into simpler mineral salts.' },
  { id: 15, topic: 'Decomposers', difficulty: 'Medium', q: 'What is the main role of decomposers in an ecosystem?', options: ['Producing oxygen', 'Hunting carnivores', 'Recycling nutrients back into the soil', 'Preventing rainfall'], answer: 2, exp: 'Decomposers release nitrates, phosphates, and other minerals back into the soil for plants to reabsorb.' },
  { id: 16, topic: 'Decomposers', difficulty: 'Challenging', q: 'If all decomposers suddenly disappeared from a rainforest, what would happen first?', options: ['Plants would grow twice as fast', 'Dead organic matter would pile up and soil nutrients would deplete', 'Herbivores would turn into carnivores', 'Sunlight would stop reaching the ground'], answer: 1, exp: 'Without decomposers, dead plants and animals would accumulate and essential nutrients would no longer recycle into the soil.' },
  { id: 17, topic: 'Food Chains', difficulty: 'Easy', q: 'In a food chain, what does the arrow (→) represent?', options: ['Lives near', 'Is eaten by / flow of energy', 'Competes with', 'Protects'], answer: 1, exp: 'Arrows always point from the organism being eaten to the organism that eats it, showing the direction of energy flow.' },
  { id: 18, topic: 'Food Chains', difficulty: 'Medium', q: 'Which food chain is written in the correct order?', options: ['Owl → Snake → Rat → Paddy', 'Paddy → Rat → Snake → Owl', 'Rat → Paddy → Snake → Owl', 'Paddy → Owl → Snake → Rat'], answer: 1, exp: 'A food chain always begins with a producer (Paddy) followed by primary (Rat), secondary (Snake), and tertiary consumers (Owl).' },
  { id: 19, topic: 'Food Chains', difficulty: 'Medium', q: 'Which group is ALWAYS at the start of a terrestrial food chain?', options: ['Primary consumers', 'Producers', 'Decomposers', 'Carnivores'], answer: 1, exp: 'Producers convert sunlight into usable chemical energy, forming the foundation of every food chain.' },
  { id: 20, topic: 'Food Webs', difficulty: 'Easy', q: 'A food web is best described as:', options: ['A single straight line of eating', 'Several interconnected food chains', 'A spider web in a forest', 'A group of only carnivores'], answer: 1, exp: 'In real ecosystems, most organisms eat more than one type of food, linking multiple food chains into a food web.' },
  { id: 21, topic: 'Food Webs', difficulty: 'Challenging', q: 'In a food web: Grass → Grasshopper → Frog → Snake. If a disease kills most frogs, what happens to the grasshopper population?', options: ['It decreases', 'It increases', 'It stays identical', 'It becomes extinct'], answer: 1, exp: 'With fewer frogs to eat them, more grasshoppers survive and reproduce, causing their population to increase.' },
  { id: 22, topic: 'Food Webs', difficulty: 'Challenging', q: 'Why is a complex food web more stable than a simple food chain?', options: ['It has fewer animals', 'Consumers have alternative food sources if one species declines', 'It needs no sunlight', 'It eliminates decomposers'], answer: 1, exp: 'Biodiversity provides alternative feeding paths so the ecosystem can recover if one population drops.' },
  { id: 23, topic: 'Biological Control', difficulty: 'Medium', q: 'Which advantage does biological control have over chemical pesticides?', options: ['It pollutes rivers', 'It kills all insects immediately', 'It is environmentally friendly and does not pollute the soil', 'It must be sprayed every day'], answer: 2, exp: 'Biological control uses natural predators (like owls or ladybirds) without leaving toxic chemical residues.' },
  { id: 24, topic: 'Biological Control', difficulty: 'Medium', q: 'Guppy fish are introduced into drains and ponds to control:', options: ['Rat populations', 'Mosquito larvae', 'Aphids on roses', 'Snails in paddy fields'], answer: 1, exp: 'Guppies feed on mosquito larvae, helping reduce the spread of dengue fever naturally.' },
  { id: 25, topic: 'Energy Flow', difficulty: 'Medium', q: 'Approximately what percentage of energy is transferred from one trophic level to the next?', options: ['1%', '10%', '50%', '90%'], answer: 1, exp: 'According to the 10% energy transfer rule, only about 10% of energy moves up to the next trophic level.' },
  { id: 26, topic: 'Energy Flow', difficulty: 'Medium', q: 'What happens to the remaining ~90% of energy at each trophic level?', options: ['It disappears completely', 'It is lost mainly as heat during respiration, movement, and waste', 'It turns into sunlight', 'It goes back into the producer'], answer: 1, exp: 'Organisms use most energy for life processes (respiration, movement, growth) and lose heat to the surroundings.' },
  { id: 27, topic: 'Energy Flow', difficulty: 'Challenging', q: 'If producers contain 10,000 kJ of energy, roughly how much energy is available to secondary consumers?', options: ['1,000 kJ', '100 kJ', '10 kJ', '9,000 kJ'], answer: 1, exp: 'Producers: 10,000 kJ → Primary consumers (10%): 1,000 kJ → Secondary consumers (10%): 100 kJ.' },
  { id: 28, topic: 'Energy Flow', difficulty: 'Challenging', q: 'Why do most food chains rarely have more than 4 or 5 trophic levels?', options: ['There is not enough water', 'So much energy is lost at each step that little remains for higher levels', 'Animals refuse to eat', 'Decomposers block the 5th level'], answer: 1, exp: 'Because ~90% of energy is lost at each transfer, top levels cannot sustain large populations.' },
  { id: 29, topic: 'Energy Flow', difficulty: 'Challenging', q: 'In a pyramid of numbers, why is the base (producers) usually wider than the top?', options: ['Producers are always heavier than trees', 'More producers are needed to support fewer consumers above them', 'Carnivores eat sunlight', 'Herbivores never reproduce'], answer: 1, exp: 'Energy decreases at higher levels, so a large number of producers is normally required to support fewer herbivores and carnivores.' },
  { id: 30, topic: 'Energy Flow', difficulty: 'Medium', q: 'Energy flow in an ecosystem is described as:', options: ['Circular and endless', 'One-way (unidirectional)', 'Random and reversed', 'Stationary'], answer: 1, exp: 'Unlike nutrients (which cycle), energy enters from the sun, flows one-way through trophic levels, and dissipates as heat.' },
  { id: 31, topic: 'Consumers', difficulty: 'Medium', q: 'In a food web, an organism that feeds on both grass and grasshoppers is acting as:', options: ['Producer and decomposer', 'Primary and secondary consumer', 'Herbivore only', 'Decomposer only'], answer: 1, exp: 'Eating grass makes it a primary consumer, while eating grasshoppers makes it a secondary consumer.' },
  { id: 32, topic: 'Decomposers', difficulty: 'Challenging', q: 'Which gas is released back into the atmosphere by decomposers during respiration?', options: ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Ozone'], answer: 1, exp: 'Decomposers respire as they break down dead organic matter, releasing carbon dioxide for plants to reuse in photosynthesis.' },
];

// ============================================================================
// 4. WEB AUDIO API SOUND EFFECTS
// ============================================================================

const playSound = (type, enabled) => {
  if (!enabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    const now = ctx.currentTime;

    if (type === 'dice') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.12);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.15);
    } else if (type === 'correct') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'wrong') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(160, now + 0.25);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === 'ladder') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(392, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.35);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'snake') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(600, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.4);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.42);
      osc.start(now);
      osc.stop(now + 0.42);
    } else if (type === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.setValueAtTime(freq, now + i * 0.12);
        g.gain.setValueAtTime(0.15, now + i * 0.12);
        g.gain.exponentialRampToValueAtTime(0.01, now + i * 0.12 + 0.4);
        o.start(now + i * 0.12);
        o.stop(now + i * 0.12 + 0.42);
      });
    }
  } catch (e) {
    // Ignore audio errors silently
  }
};

// ============================================================================
// 5. FIREBASE / LOCALSTORAGE SYNC INITIALIZATION
// ============================================================================

const appId = typeof __app_id !== 'undefined' ? __app_id : 'ecoquest-dam-ular';
let firebaseDb = null;
let firebaseAuth = null;

try {
  if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    const cfg = JSON.parse(__firebase_config);
    const fbApp = getApps().length === 0 ? initializeApp(cfg) : getApps()[0];
    firebaseAuth = getAuth(fbApp);
    firebaseDb = getFirestore(fbApp);
  }
} catch (err) {
  console.warn('Firebase unavailable, using localStorage multi-tab sync fallback.', err);
}

const LOCAL_KEY_PREFIX = 'ecoquest_room_';

const formatTime = (ms) => {
  const safe = Math.max(0, Math.floor((ms || 0) / 1000));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const generateRoomCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
};

// Strict Winner Ranking Algorithm
const rankPlayers = (playersMap) => {
  const list = Object.values(playersMap || {});
  return [...list].sort((a, b) => {
    const aDone = a.tile >= 50 || Boolean(a.completionTimeMs);
    const bDone = b.tile >= 50 || Boolean(b.completionTimeMs);
    if (aDone && !bDone) return -1;
    if (!aDone && bDone) return 1;
    // Priority 1: Highest Total Score
    if ((b.score || 0) !== (a.score || 0)) return (b.score || 0) - (a.score || 0);
    // Priority 2: Shortest Completion Time (if both finished)
    if (aDone && bDone) {
      return (a.completionTimeMs || Infinity) - (b.completionTimeMs || Infinity);
    }
    // Unfinished tie-breaker: further tile progress
    return (b.tile || 1) - (a.tile || 1);
  });
};

// ============================================================================
// 6. 50-TILE 3D SERPENTINE GAME BOARD COMPONENT
// ============================================================================

const GameBoard = ({ playersMap = {}, currentTurnId = null, compact = false }) => {
  const [hoveredTile, setHoveredTile] = useState(null);

  // Group players by tile for collision offset
  const playersByTile = useMemo(() => {
    const grouped = {};
    Object.values(playersMap).forEach((p) => {
      const t = Math.min(50, Math.max(1, p.tile || 1));
      if (!grouped[t]) grouped[t] = [];
      grouped[t].push(p);
    });
    return grouped;
  }, [playersMap]);

  // Continuous white path polyline points
  const pathPoints = useMemo(() => {
    const pts = [];
    for (let i = 1; i <= 50; i++) {
      const { x, y } = getTileCenter(i);
      pts.push(`${x},${y}`);
    }
    return pts.join(' ');
  }, []);

  return (
    <div className="relative w-full select-none">
      {/* Wooden Outer Frame */}
      <div
        className="relative rounded-3xl p-2 sm:p-3 shadow-2xl border-4"
        style={{
          backgroundColor: '#6E3B1E',
          borderColor: '#4A2511',
          boxShadow: '0 14px 0 #3E1E0C, 0 24px 40px rgba(0,0,0,0.35)',
        }}
      >
        {/* Inner Emerald-Green Board */}
        <div
          className="relative rounded-2xl p-1.5 sm:p-2.5 overflow-hidden"
          style={{
            backgroundColor: '#459B38',
            backgroundImage: 'radial-gradient(circle at 20% 20%, #52B144 0%, #3E8E32 100%)',
          }}
        >
          {/* SVG Overlay for White Path, Ladders, and Snakes */}
          <svg
            viewBox="0 0 1000 500"
            className="absolute inset-0 w-full h-full pointer-events-none z-10 p-1.5 sm:p-2.5"
            preserveAspectRatio="none"
          >
            {/* Continuous White Serpentine Path */}
            <polyline
              points={pathPoints}
              fill="none"
              stroke="rgba(255,255,255,0.65)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points={pathPoints}
              fill="none"
              stroke="rgba(255,255,255,0.9)"
              strokeWidth="4"
              strokeDasharray="10 10"
              strokeLinecap="round"
            />

            {/* 4 Wooden Ladders */}
            {LADDERS.map((lad, idx) => {
              const p1 = getTileCenter(lad.from);
              const p2 = getTileCenter(lad.to);
              const dx = p2.x - p1.x;
              const dy = p2.y - p1.y;
              const len = Math.hypot(dx, dy);
              const nx = (-dy / len) * 11;
              const ny = (dx / len) * 11;
              const steps = Math.max(4, Math.floor(len / 34));
              return (
                <g key={idx} filter="drop-shadow(2px 4px 3px rgba(0,0,0,0.4))">
                  {/* Side Rails */}
                  <line x1={p1.x + nx} y1={p1.y + ny} x2={p2.x + nx} y2={p2.y + ny} stroke="#5C3317" strokeWidth="9" strokeLinecap="round" />
                  <line x1={p1.x - nx} y1={p1.y - ny} x2={p2.x - nx} y2={p2.y - ny} stroke="#5C3317" strokeWidth="9" strokeLinecap="round" />
                  <line x1={p1.x + nx} y1={p1.y + ny} x2={p2.x + nx} y2={p2.y + ny} stroke="#A06535" strokeWidth="4.5" strokeLinecap="round" />
                  <line x1={p1.x - nx} y1={p1.y - ny} x2={p2.x - nx} y2={p2.y - ny} stroke="#A06535" strokeWidth="4.5" strokeLinecap="round" />
                  {/* Rungs */}
                  {Array.from({ length: steps - 1 }).map((_, s) => {
                    const t = (s + 1) / steps;
                    const rx = p1.x + dx * t;
                    const ry = p1.y + dy * t;
                    return (
                      <line
                        key={s}
                        x1={rx + nx}
                        y1={ry + ny}
                        x2={rx - nx}
                        y2={ry - ny}
                        stroke="#8B5A2B"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* 4 Spotted Cartoon Snakes */}
            {SNAKES.map((sn, idx) => {
              const head = getTileCenter(sn.from);
              const tail = getTileCenter(sn.to);
              const mx = (head.x + tail.x) / 2;
              const my = (head.y + tail.y) / 2;
              const c1x = head.x + (mx - head.x) * 0.4 + sn.curve * 1.8;
              const c1y = head.y + (my - head.y) * 0.4 - sn.curve;
              const c2x = tail.x + (mx - tail.x) * 0.4 - sn.curve * 1.8;
              const c2y = tail.y + (my - tail.y) * 0.4 + sn.curve;
              const d = `M ${head.x} ${head.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tail.x} ${tail.y}`;

              return (
                <g key={idx} filter="drop-shadow(2px 4px 3px rgba(0,0,0,0.4))">
                  {/* Snake Body Outline */}
                  <path d={d} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="22" strokeLinecap="round" />
                  {/* Snake Body Base */}
                  <path d={d} fill="none" stroke={sn.body} strokeWidth="16" strokeLinecap="round" />
                  {/* Polka Dots */}
                  <path d={d} fill="none" stroke={sn.spots} strokeWidth="9" strokeDasharray="1 18" strokeLinecap="round" />
                  {/* Cartoon Head */}
                  <circle cx={head.x} cy={head.y} r="14" fill={sn.body} stroke="#1E293B" strokeWidth="2" />
                  {/* Forked Tongue */}
                  <path d={`M ${head.x} ${head.y + 12} L ${head.x} ${head.y + 20} L ${head.x - 4} ${head.y + 25} M ${head.x} ${head.y + 20} L ${head.x + 4} ${head.y + 25}`} stroke="#EF4444" strokeWidth="2" fill="none" />
                  {/* Expressive Eyes */}
                  <circle cx={head.x - 5} cy={head.y - 3} r="4.2" fill="#FFFFFF" />
                  <circle cx={head.x + 5} cy={head.y - 3} r="4.2" fill="#FFFFFF" />
                  <circle cx={head.x - 5} cy={head.y - 3} r="2" fill="#1E293B" />
                  <circle cx={head.x + 5} cy={head.y - 3} r="2" fill="#1E293B" />
                </g>
              );
            })}
          </svg>

          {/* 5x10 Serpentine Grid */}
          <div className="relative z-20 grid grid-rows-5 gap-1.5 sm:gap-2">
            {BOARD_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="grid grid-cols-10 gap-1.5 sm:gap-2">
                {row.map((num) => {
                  const spec = SPECIAL_TILES[num];
                  const bg = spec ? spec.color : '#F3EFE0';
                  const bevel = spec ? spec.bevel : '#D2CBB3';
                  const isDarkTile = Boolean(spec);
                  const ladder = LADDERS.find((l) => l.from === num);
                  const snake = SNAKES.find((s) => s.from === num);
                  const occupants = playersByTile[num] || [];

                  return (
                    <div
                      key={num}
                      onMouseEnter={() => setHoveredTile(num)}
                      onMouseLeave={() => setHoveredTile(null)}
                      className="relative aspect-square rounded-lg sm:rounded-xl flex flex-col items-center justify-center transition-transform hover:scale-105 cursor-pointer"
                      style={{
                        backgroundColor: bg,
                        boxShadow: `0 4px 0 ${bevel}, 0 6px 10px rgba(0,0,0,0.2)`,
                        color: isDarkTile ? '#FFFFFF' : '#212529',
                      }}
                    >
                      {/* Tile Number */}
                      <span
                        className={`font-fredoka font-bold leading-none ${
                          compact ? 'text-[10px] sm:text-xs' : 'text-xs sm:text-sm md:text-base'
                        }`}
                      >
                        {num}
                      </span>
                      {/* Special label */}
                      {spec && !compact && (
                        <span className="text-[7px] sm:text-[9px] font-bold uppercase tracking-wide opacity-95 mt-0.5">
                          {spec.label}
                        </span>
                      )}
                      {/* Hover Tooltip */}
                      {hoveredTile === num && (
                        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 w-36 bg-slate-900/95 text-white text-[10px] p-2 rounded-lg shadow-xl pointer-events-none text-center">
                          <div className="font-bold text-amber-300">Tile {num}</div>
                          <div>{spec ? spec.desc : 'Standard rainforest trail tile.'}</div>
                          {ladder && <div className="text-emerald-300 mt-0.5">🪜 {ladder.name} → {ladder.to}</div>}
                          {snake && <div className="text-rose-300 mt-0.5">🐍 {snake.name} → {snake.to}</div>}
                        </div>
                      )}

                      {/* Player Avatars with horizontal collision offset */}
                      {occupants.length > 0 && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          {occupants.map((p, idx) => {
                            const offset = (idx - (occupants.length - 1) / 2) * (compact ? 10 : 14);
                            const isTurn = p.id === currentTurnId;
                            return (
                              <div
                                key={p.id}
                                className="absolute flex flex-col items-center transition-all duration-500"
                                style={{
                                  transform: `translate(${offset}px, -4px)`,
                                  zIndex: isTurn ? 40 : 30 + idx,
                                }}
                              >
                                <div className={`${isTurn ? 'animate-bounce' : ''}`}>
                                  <AnimalAvatar config={p.avatar} size={compact ? 22 : 34} />
                                </div>
                                {!compact && (
                                  <span className="text-[8px] font-bold bg-slate-900/85 text-white px-1 rounded leading-tight truncate max-w-[44px]">
                                    {p.name}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Legend Pill */}
      <div className="flex justify-center mt-3">
        <div className="inline-flex flex-wrap items-center justify-center gap-3 sm:gap-5 bg-white/95 backdrop-blur rounded-full px-4 sm:px-6 py-2 shadow-lg border border-emerald-100 text-xs sm:text-sm font-bold text-slate-700">
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm inline-block shadow-sm" style={{ backgroundColor: '#40C057' }} />
            <span>Eco mission</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm inline-block shadow-sm" style={{ backgroundColor: '#F59F00' }} />
            <span>Bonus</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm inline-block shadow-sm" style={{ backgroundColor: '#15AABF' }} />
            <span>Challenge</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3.5 h-3.5 rounded-sm inline-block shadow-sm" style={{ backgroundColor: '#7950F2' }} />
            <span>Bus</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 7. 3D ANIMATED DICE COMPONENT
// ============================================================================

const Dice3D = ({ value = 1, rolling = false, disabled = false, onRoll }) => {
  const dotsMap = {
    1: [[50, 50]],
    2: [[28, 28], [72, 72]],
    3: [[28, 28], [50, 50], [72, 72]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
    6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
  };
  const dots = dotsMap[value] || dotsMap[1];

  return (
    <button
      onClick={onRoll}
      disabled={disabled || rolling}
      className={`group flex flex-col items-center gap-2 transition-all ${
        disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-95'
      }`}
    >
      <div
        className={`w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white border-2 border-slate-200 flex items-center justify-center shadow-lg transition-transform duration-300 ${
          rolling ? 'animate-spin' : 'group-hover:-translate-y-1'
        }`}
        style={{
          boxShadow: '0 6px 0 #CBD5E1, 0 12px 20px rgba(0,0,0,0.2)',
        }}
      >
        <svg viewBox="0 0 100 100" className="w-12 h-12 sm:w-14 sm:h-14">
          {dots.map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="10" fill={value === 1 || value === 6 ? '#EA580C' : '#1E293B'} />
          ))}
        </svg>
      </div>
      <span
        className={`px-4 py-1.5 rounded-full font-fredoka font-bold text-xs sm:text-sm tracking-wide shadow ${
          disabled
            ? 'bg-slate-200 text-slate-500'
            : 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-orange-300/60'
        }`}
      >
        {rolling ? 'ROLLING...' : 'ROLL DICE'}
      </span>
    </button>
  );
};

// ============================================================================
// 8. MAIN APPLICATION COMPONENT
// ============================================================================

export default function App() {
  // User / Auth State
  const [userId, setUserId] = useState(() => `usr_${Math.random().toString(36).slice(2, 10)}`);
  const [role, setRole] = useState(null); // 'teacher' | 'student' | null
  const [screen, setScreen] = useState('landing'); // 'landing' | 'avatar' | 'lobby' | 'game' | 'teacher'
  const [roomCode, setRoomCode] = useState('');
  const [joinInput, setJoinInput] = useState('');
  const [roomData, setRoomData] = useState(null);

  // Avatar customization
  const [nickname, setNickname] = useState('');
  const [avatarConfig, setAvatarConfig] = useState({
    species: 'tiger',
    color: '#F59E0B',
    hat: 'safari',
    eyewear: 'none',
    outfit: 'scarf',
  });

  // UI & Gameplay local state
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showRules, setShowRules] = useState(false);
  const [diceRolling, setDiceRolling] = useState(false);
  const [pendingRoll, setPendingRoll] = useState(null);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [questionSubmitted, setQuestionSubmitted] = useState(false);
  const [toast, setToast] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [teacherTab, setTeacherTab] = useState('live'); // 'live' | 'analytics' | 'report'
  const [nowTick, setNowTick] = useState(Date.now());

  const showToast = useCallback((msg, type = 'info') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3200);
  }, []);

  // 1) Firebase Auth initialization
  useEffect(() => {
    if (!firebaseAuth) return;
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(firebaseAuth, __initial_auth_token);
        } else {
          await signInAnonymously(firebaseAuth);
        }
      } catch (e) {
        console.warn('Auth fallback active');
      }
    };
    initAuth();
    const unsub = onAuthStateChanged(firebaseAuth, (u) => {
      if (u) setUserId(u.uid);
    });
    return () => unsub();
  }, []);

  // 2) Parse URL params (?room=XXXXXX&role=student)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const r = params.get('room');
    const rl = params.get('role');
    if (r) {
      setJoinInput(r.toUpperCase());
      setRoomCode(r.toUpperCase());
    }
    if (rl === 'student' && r) {
      setRole('student');
      setScreen('avatar');
    }
  }, []);

  // 3) Timer tick (1s) for live official & individual clocks
  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 500);
    return () => clearInterval(interval);
  }, []);

  // Sync Room Write helper (Firestore + localStorage multi-tab fallback)
  const writeRoom = useCallback(
    async (code, nextData) => {
      const payload = { ...nextData, updatedAt: Date.now() };
      setRoomData(payload);
      try {
        localStorage.setItem(LOCAL_KEY_PREFIX + code, JSON.stringify(payload));
      } catch (e) {
        // ignore storage quota
      }
      if (firebaseDb) {
        try {
          const ref = doc(firebaseDb, 'artifacts', appId, 'public', 'data', 'gameRooms', code);
          await setDoc(ref, payload);
        } catch (err) {
          console.warn('Firestore write fallback to local:', err);
        }
      }
    },
    []
  );

  // Subscribe to Room Updates (Firestore onSnapshot + localStorage event)
  useEffect(() => {
    if (!roomCode) return;

    const loadLocal = () => {
      try {
        const raw = localStorage.getItem(LOCAL_KEY_PREFIX + roomCode);
        if (raw) {
          const parsed = JSON.parse(raw);
          setRoomData(parsed);
        }
      } catch (e) {
        // ignore
      }
    };
    loadLocal();

    const handleStorage = (ev) => {
      if (ev.key === LOCAL_KEY_PREFIX + roomCode && ev.newValue) {
        try {
          setRoomData(JSON.parse(ev.newValue));
        } catch (e) {}
      }
    };
    window.addEventListener('storage', handleStorage);

    let unsub = null;
    if (firebaseDb) {
      const ref = doc(firebaseDb, 'artifacts', appId, 'public', 'data', 'gameRooms', roomCode);
      unsub = onSnapshot(
        ref,
        (snap) => {
          if (snap.exists()) {
            setRoomData(snap.data());
          }
        },
        (err) => {
          console.warn('Firestore listener error, using local sync:', err);
        }
      );
    }

    return () => {
      window.removeEventListener('storage', handleStorage);
      if (unsub) unsub();
    };
  }, [roomCode]);

  // Auto-transition student from lobby to game when teacher starts
  useEffect(() => {
    if (role === 'student' && roomData?.status === 'playing' && screen === 'lobby') {
      setScreen('game');
      showToast('The EcoQuest Race has started!', 'success');
    }
  }, [role, roomData?.status, screen, showToast]);

  // Compute Official Elapsed Time accurately with Pause/Resume
  const officialElapsedMs = useMemo(() => {
    if (!roomData?.startedAt) return 0;
    const paused = roomData.pausedAt ? nowTick - roomData.pausedAt : 0;
    return Math.max(0, nowTick - roomData.startedAt - (roomData.totalPausedMs || 0) - paused);
  }, [roomData, nowTick]);

  // Ranked Players list
  const rankedPlayers = useMemo(() => rankPlayers(roomData?.players), [roomData?.players]);
  const currentTurnId =
    roomData?.turnOrder && roomData.turnOrder.length > 0
      ? roomData.turnOrder[roomData.currentTurnIndex % roomData.turnOrder.length]
      : null;
  const isMyTurn = role === 'student' && roomData?.status === 'playing' && !roomData?.pausedAt && currentTurnId === userId;
  const myPlayer = roomData?.players?.[userId] || null;

  // -------------------- TEACHER ACTIONS --------------------
  const handleCreateRoom = async () => {
    const code = generateRoomCode();
    const initial = {
      roomCode: code,
      teacherId: userId,
      status: 'waiting', // 'waiting' | 'playing' | 'ended'
      endRule: 'first', // 'first' | 'all'
      players: {},
      turnOrder: [],
      currentTurnIndex: 0,
      lastDice: 1,
      usedQuestionIds: [],
      questionStats: {}, // { [qid]: { a:0, b:0, c:0, d:0, correct:0, total:0 } }
      startedAt: null,
      pausedAt: null,
      totalPausedMs: 0,
      endedAt: null,
    };
    setRole('teacher');
    setRoomCode(code);
    await writeRoom(code, initial);
    setScreen('teacher');
    showToast(`Room ${code} created! Share the student link to begin.`, 'success');
  };

  const handleCopyLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?room=${roomCode}&role=student`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
    showToast('Student invite link copied!', 'success');
  };

  const handleStartRace = async () => {
    if (!roomData) return;
    const ids = Object.keys(roomData.players || {});
    if (ids.length === 0) {
      showToast('Wait for at least 1 student to join before starting.', 'error');
      return;
    }
    await writeRoom(roomCode, {
      ...roomData,
      status: 'playing',
      turnOrder: ids,
      currentTurnIndex: 0,
      startedAt: Date.now(),
      pausedAt: null,
      totalPausedMs: 0,
    });
    showToast('Race started!', 'success');
  };

  const handleTogglePause = async () => {
    if (!roomData || roomData.status !== 'playing') return;
    if (roomData.pausedAt) {
      const pauseDuration = Date.now() - roomData.pausedAt;
      await writeRoom(roomCode, {
        ...roomData,
        pausedAt: null,
        totalPausedMs: (roomData.totalPausedMs || 0) + pauseDuration,
      });
      showToast('Game resumed!', 'success');
    } else {
      await writeRoom(roomCode, {
        ...roomData,
        pausedAt: Date.now(),
      });
      showToast('Game paused.', 'info');
    }
  };

  const handleSkipTurn = async () => {
    if (!roomData || !roomData.turnOrder?.length) return;
    const nextIdx = (roomData.currentTurnIndex + 1) % roomData.turnOrder.length;
    await writeRoom(roomCode, { ...roomData, currentTurnIndex: nextIdx });
    showToast('Skipped to next student.', 'info');
  };

  const handleEndGame = async () => {
    if (!roomData) return;
    playSound('win', soundEnabled);
    await writeRoom(roomCode, {
      ...roomData,
      status: 'ended',
      endedAt: Date.now(),
      pausedAt: null,
    });
    showToast('Game ended! Champion crowned.', 'success');
  };

  const handleResetGame = async () => {
    if (!roomData) return;
    const resetPlayers = {};
    Object.values(roomData.players || {}).forEach((p) => {
      resetPlayers[p.id] = {
        ...p,
        tile: 1,
        score: 0,
        correct: 0,
        incorrect: 0,
        completionTimeMs: null,
      };
    });
    await writeRoom(roomCode, {
      ...roomData,
      status: 'waiting',
      players: resetPlayers,
      currentTurnIndex: 0,
      lastDice: 1,
      usedQuestionIds: [],
      questionStats: {},
      startedAt: null,
      pausedAt: null,
      totalPausedMs: 0,
      endedAt: null,
    });
    showToast('Game reset to starting line!', 'info');
  };

  const handleExportCSV = () => {
    const headers = ['Rank', 'Name', 'Species', 'Tile', 'Score', 'Correct', 'Incorrect', 'Accuracy %', 'Completion Time', 'Status'];
    const rows = rankedPlayers.map((p, i) => {
      const total = (p.correct || 0) + (p.incorrect || 0);
      const acc = total > 0 ? Math.round(((p.correct || 0) / total) * 100) : 0;
      const done = p.tile >= 50 || Boolean(p.completionTimeMs);
      return [
        i + 1,
        `"${p.name}"`,
        p.avatar?.species || 'tiger',
        p.tile || 1,
        p.score || 0,
        p.correct || 0,
        p.incorrect || 0,
        `${acc}%`,
        done ? formatTime(p.completionTimeMs) : formatTime(officialElapsedMs),
        done ? 'Finished' : 'Racing',
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EcoQuest_Report_${roomCode || 'Class'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('CSV Report downloaded!', 'success');
  };

  // -------------------- STUDENT ACTIONS --------------------
  const handleJoinRoomSubmit = async () => {
    const cleanCode = joinInput.trim().toUpperCase();
    if (!cleanCode) {
      showToast('Please enter a 6-character Room Code.', 'error');
      return;
    }
    if (!nickname.trim()) {
      showToast('Please enter your explorer nickname!', 'error');
      return;
    }
    setRole('student');
    setRoomCode(cleanCode);

    // Load existing room from local or create shell if testing standalone
    let current = roomData;
    if (!current || current.roomCode !== cleanCode) {
      try {
        const raw = localStorage.getItem(LOCAL_KEY_PREFIX + cleanCode);
        if (raw) current = JSON.parse(raw);
      } catch (e) {}
    }

    const baseRoom = current || {
      roomCode: cleanCode,
      status: 'waiting',
      endRule: 'first',
      players: {},
      turnOrder: [],
      currentTurnIndex: 0,
      lastDice: 1,
      usedQuestionIds: [],
      questionStats: {},
      startedAt: null,
      pausedAt: null,
      totalPausedMs: 0,
    };

    const updatedPlayers = {
      ...(baseRoom.players || {}),
      [userId]: {
        id: userId,
        name: nickname.trim(),
        avatar: avatarConfig,
        tile: 1,
        score: 0,
        correct: 0,
        incorrect: 0,
        completionTimeMs: null,
      },
    };

    const nextTurnOrder = baseRoom.turnOrder?.includes(userId)
      ? baseRoom.turnOrder
      : [...(baseRoom.turnOrder || []), userId];

    await writeRoom(cleanCode, {
      ...baseRoom,
      players: updatedPlayers,
      turnOrder: nextTurnOrder,
    });

    setScreen(baseRoom.status === 'playing' ? 'game' : 'lobby');
    showToast(`Joined room ${cleanCode}!`, 'success');
  };

  const handleRollDice = () => {
    if (!isMyTurn || diceRolling || activeQuestion) return;
    playSound('dice', soundEnabled);
    setDiceRolling(true);

    setTimeout(() => {
      const rolled = Math.floor(Math.random() * 6) + 1;
      setDiceRolling(false);
      setPendingRoll(rolled);

      // Pick a non-repeating question
      const used = roomData?.usedQuestionIds || [];
      let available = QUESTION_BANK.filter((q) => !used.includes(q.id));
      if (available.length === 0) available = QUESTION_BANK;
      const picked = available[Math.floor(Math.random() * available.length)];

      setActiveQuestion(picked);
      setSelectedOption(null);
      setQuestionSubmitted(false);
    }, 650);
  };

  const handleSubmitAnswer = async (optIdx) => {
    if (questionSubmitted || !activeQuestion || !roomData) return;
    setSelectedOption(optIdx);
    setQuestionSubmitted(true);

    const isCorrect = optIdx === activeQuestion.answer;
    const p = roomData.players[userId];
    if (!p) return;

    let newScore = isCorrect ? (p.score || 0) + 100 : Math.max(0, (p.score || 0) - 50);
    let newTile = p.tile || 1;
    let extraTurn = false;
    let finishTime = p.completionTimeMs || null;
    let eventNote = '';

    if (isCorrect) {
      playSound('correct', soundEnabled);
      newTile = Math.min(50, newTile + (pendingRoll || 1));

      // Check Special Tile Bonus / Extra Turn
      const spec = SPECIAL_TILES[newTile];
      if (spec?.bonus) {
        newScore += spec.bonus;
        eventNote = ` +${spec.bonus} ${spec.label} Bonus!`;
      }
      if (spec?.extraTurn) {
        extraTurn = true;
        eventNote = ' Eco-Bus Express! Extra Turn!';
      }

      // Check Ladders
      const lad = LADDERS.find((l) => l.from === newTile);
      if (lad) {
        newTile = lad.to;
        playSound('ladder', soundEnabled);
        eventNote += ` Climbed ${lad.name} to Tile ${lad.to}!`;
      }

      // Check Snakes
      const sn = SNAKES.find((s) => s.from === newTile);
      if (sn) {
        newTile = sn.to;
        playSound('snake', soundEnabled);
        eventNote += ` Slid down ${sn.name} to Tile ${sn.to}!`;
      }

      if (newTile >= 50 && !finishTime) {
        finishTime = officialElapsedMs;
        playSound('win', soundEnabled);
      }
    } else {
      playSound('wrong', soundEnabled);
    }

    // Update Question Analytics
    const qStats = { ...(roomData.questionStats || {}) };
    const prevQ = qStats[activeQuestion.id] || { a: 0, b: 0, c: 0, d: 0, correct: 0, total: 0 };
    const keyMap = ['a', 'b', 'c', 'd'];
    qStats[activeQuestion.id] = {
      ...prevQ,
      [keyMap[optIdx]]: (prevQ[keyMap[optIdx]] || 0) + 1,
      correct: prevQ.correct + (isCorrect ? 1 : 0),
      total: prevQ.total + 1,
    };

    const nextPlayers = {
      ...roomData.players,
      [userId]: {
        ...p,
        tile: newTile,
        score: newScore,
        correct: (p.correct || 0) + (isCorrect ? 1 : 0),
        incorrect: (p.incorrect || 0) + (isCorrect ? 0 : 1),
        completionTimeMs: finishTime,
      },
    };

    let nextStatus = roomData.status;
    if (finishTime) {
      if (roomData.endRule === 'first') {
        nextStatus = 'ended';
      } else {
        const allDone = Object.values(nextPlayers).every((pl) => pl.tile >= 50);
        if (allDone) nextStatus = 'ended';
      }
    }

    const nextTurnIdx = extraTurn
      ? roomData.currentTurnIndex
      : (roomData.currentTurnIndex + 1) % Math.max(1, roomData.turnOrder?.length || 1);

    await writeRoom(roomCode, {
      ...roomData,
      players: nextPlayers,
      lastDice: pendingRoll || roomData.lastDice,
      usedQuestionIds: [...new Set([...(roomData.usedQuestionIds || []), activeQuestion.id])],
      questionStats: qStats,
      currentTurnIndex: nextTurnIdx,
      status: nextStatus,
      endedAt: nextStatus === 'ended' ? Date.now() : null,
    });

    if (eventNote) showToast(eventNote.trim(), isCorrect ? 'success' : 'error');
  };

  const handleCloseQuestion = () => {
    setActiveQuestion(null);
    setSelectedOption(null);
    setQuestionSubmitted(false);
    setPendingRoll(null);
  };

  // ==========================================================================
  // RENDER HELPERS
  // ==========================================================================

  const bgStyle = {
    background: 'linear-gradient(180deg, #38BDF8 0%, #BAE6FD 36%, #4ADE80 72%, #15803D 100%)',
  };

  return (
    <div className="min-h-screen w-full font-nunito relative overflow-x-hidden" style={bgStyle}>
      {/* Load Google Fonts */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@600;700;800&display=swap');
        .font-fredoka { font-family: 'Fredoka', cursive, sans-serif; }
        .font-nunito { font-family: 'Nunito', sans-serif; }
      `}</style>

      {/* Decorative Clouds & Rainforest Hibiscus Corners */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute top-6 left-10 w-36 h-12 bg-white/75 rounded-full blur-[1px]" />
        <div className="absolute top-12 right-16 w-48 h-14 bg-white/70 rounded-full blur-[1px]" />
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-emerald-900/60 to-transparent" />
      </div>

      {/* Top Header Bar with Canva Branding Badge */}
      <header className="relative z-30 flex flex-wrap items-center justify-between gap-3 px-4 py-3 max-w-7xl mx-auto">
        <button
          onClick={() => setScreen('landing')}
          className="inline-flex items-center gap-3 bg-white/95 rounded-full px-5 py-2 shadow-lg border-2 border-white hover:scale-[1.02] transition-transform cursor-pointer"
        >
          <span className="font-fredoka font-bold text-xl sm:text-2xl text-orange-500">EcoQuest</span>
          <span className="h-6 w-px bg-slate-300" />
          <div className="text-left leading-tight">
            <div className="text-xs sm:text-sm font-extrabold text-slate-800">Dam Ular</div>
            <div className="text-[10px] font-bold text-emerald-600">Energy flow adventure!</div>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSoundEnabled((s) => !s)}
            className="bg-white/90 hover:bg-white p-2.5 rounded-full shadow-md text-slate-700 cursor-pointer"
            title="Toggle Sound"
          >
            {soundEnabled ? <Volume2 className="w-5 h-5 text-emerald-600" /> : <VolumeX className="w-5 h-5 text-slate-400" />}
          </button>
          <button
            onClick={() => setShowRules(true)}
            className="inline-flex items-center gap-1.5 bg-white/90 hover:bg-white px-4 py-2 rounded-full shadow-md text-sm font-bold text-slate-700 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-orange-500" />
            <span>Rules</span>
          </button>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-full shadow-2xl font-bold text-sm text-white bg-slate-900/95 border border-white/20 animate-bounce">
          {toast.msg}
        </div>
      )}

      {/* MAIN CONTENT */}
      <main className="relative z-20 max-w-7xl mx-auto px-3 sm:px-6 pb-12">
        {/* ---------------- LANDING SCREEN ---------------- */}
        {screen === 'landing' && (
          <div className="flex flex-col items-center justify-center py-8 sm:py-14 text-center">
            <div className="inline-flex items-center gap-2 bg-white/90 text-emerald-800 font-extrabold text-xs sm:text-sm px-4 py-1.5 rounded-full shadow mb-4">
              <Sparkles className="w-4 h-4 text-amber-500" />
              Form 2 KSSM Science • Chapter 2: Energy Flow in Ecosystem
            </div>
            <h1 className="font-fredoka font-bold text-4xl sm:text-6xl text-white drop-shadow-[0_4px_0_rgba(27,94,32,0.9)] max-w-3xl leading-tight">
              EcoQuest: Energy Flow Adventure!
            </h1>
            <p className="mt-3 text-emerald-950 font-bold text-base sm:text-lg max-w-2xl bg-white/75 backdrop-blur rounded-2xl px-5 py-2.5 shadow">
              Play live 3D Dam Ular with your class! Roll the dice, answer science MCQs, climb canopy ladders, dodge rainforest snakes, and race to Tile 50.
            </p>

            <div className="grid sm:grid-cols-2 gap-6 mt-10 w-full max-w-3xl">
              {/* Teacher Card */}
              <div className="bg-white/95 rounded-3xl p-6 shadow-2xl border-b-8 border-emerald-700 flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-4">
                  <GraduationCap className="w-9 h-9" />
                </div>
                <h2 className="font-fredoka font-bold text-2xl text-slate-800">Host as Teacher</h2>
                <p className="text-sm text-slate-600 font-semibold mt-1 mb-6">
                  Create a live room, share the invite link, monitor real-time board progress, analytics, and export CSV reports.
                </p>
                <button
                  onClick={handleCreateRoom}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-500 text-white font-fredoka font-bold text-lg shadow-lg hover:brightness-110 transition cursor-pointer"
                >
                  Create Live Room
                </button>
              </div>

              {/* Student Card */}
              <div className="bg-white/95 rounded-3xl p-6 shadow-2xl border-b-8 border-orange-500 flex flex-col items-center">
                <div className="w-16 h-16 rounded-2xl bg-orange-100 text-orange-600 flex items-center justify-center mb-4">
                  <Gamepad2 className="w-9 h-9" />
                </div>
                <h2 className="font-fredoka font-bold text-2xl text-slate-800">Join as Student</h2>
                <p className="text-sm text-slate-600 font-semibold mt-1 mb-4">
                  Enter your teacher&apos;s 6-character Room Code and customize your rainforest animal avatar!
                </p>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="ROOM CODE"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                  className="w-full text-center font-fredoka font-bold tracking-widest text-xl py-2.5 rounded-xl border-2 border-orange-300 focus:border-orange-500 focus:outline-none mb-3 uppercase"
                />
                <button
                  onClick={() => {
                    setRole('student');
                    setScreen('avatar');
                  }}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-fredoka font-bold text-lg shadow-lg hover:brightness-110 transition cursor-pointer"
                >
                  Enter Avatar Studio
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- AVATAR STUDIO SCREEN ---------------- */}
        {screen === 'avatar' && (
          <div className="max-w-4xl mx-auto bg-white/95 rounded-3xl p-5 sm:p-8 shadow-2xl border-b-8 border-emerald-700 mt-4">
            <h2 className="font-fredoka font-bold text-3xl text-emerald-800 text-center mb-6">
              Explorer Avatar Studio
            </h2>
            <div className="grid md:grid-cols-12 gap-6 items-center">
              {/* Live Preview Stage */}
              <div className="md:col-span-5 flex flex-col items-center bg-gradient-to-b from-sky-100 to-emerald-100 rounded-3xl p-6 border-2 border-emerald-200">
                <AnimalAvatar config={avatarConfig} size={180} />
                <input
                  type="text"
                  maxLength={14}
                  placeholder="Enter your nickname..."
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="mt-4 w-full text-center font-fredoka font-bold text-lg py-2.5 px-4 rounded-xl border-2 border-emerald-400 focus:outline-none focus:border-orange-500 bg-white"
                />
                <input
                  type="text"
                  maxLength={6}
                  placeholder="6-Char Room Code"
                  value={joinInput}
                  onChange={(e) => setJoinInput(e.target.value.toUpperCase())}
                  className="mt-2.5 w-full text-center font-fredoka font-bold tracking-widest text-base py-2 px-4 rounded-xl border-2 border-orange-300 bg-white uppercase"
                />
                <button
                  onClick={handleJoinRoomSubmit}
                  className="mt-4 w-full py-3 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 text-white font-fredoka font-bold text-lg shadow-lg hover:brightness-110 cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>Join Lobby</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>

              {/* Customization Controls */}
              <div className="md:col-span-7 space-y-4">
                <div>
                  <label className="text-xs font-extrabold uppercase text-slate-500">1. Rainforest Species</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1.5">
                    {SPECIES_LIST.map((sp) => (
                      <button
                        key={sp.id}
                        onClick={() => setAvatarConfig((c) => ({ ...c, species: sp.id, color: sp.defaultColor }))}
                        className={`px-2 py-2 rounded-xl text-xs font-bold border-2 cursor-pointer transition ${
                          avatarConfig.species === sp.id
                            ? 'bg-emerald-100 border-emerald-600 text-emerald-900'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {sp.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-extrabold uppercase text-slate-500">2. Fur / Plumage Color</label>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {FUR_COLORS.map((col) => (
                      <button
                        key={col.id}
                        onClick={() => setAvatarConfig((c) => ({ ...c, color: col.hex }))}
                        className={`w-9 h-9 rounded-full border-4 cursor-pointer transition ${
                          avatarConfig.color === col.hex ? 'border-slate-900 scale-110' : 'border-white shadow'
                        }`}
                        style={{ backgroundColor: col.hex }}
                        title={col.name}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-extrabold uppercase text-slate-500">3. Headgear</label>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {HATS.map((h) => (
                      <button
                        key={h.id}
                        onClick={() => setAvatarConfig((c) => ({ ...c, hat: h.id }))}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 cursor-pointer ${
                          avatarConfig.hat === h.id
                            ? 'bg-amber-100 border-amber-500 text-amber-900'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        {h.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-extrabold uppercase text-slate-500">4. Eyewear</label>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {EYEWEAR.map((ew) => (
                      <button
                        key={ew.id}
                        onClick={() => setAvatarConfig((c) => ({ ...c, eyewear: ew.id }))}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 cursor-pointer ${
                          avatarConfig.eyewear === ew.id
                            ? 'bg-sky-100 border-sky-500 text-sky-900'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        {ew.name}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-extrabold uppercase text-slate-500">5. Outfit</label>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {OUTFITS.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => setAvatarConfig((c) => ({ ...c, outfit: o.id }))}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border-2 cursor-pointer ${
                          avatarConfig.outfit === o.id
                            ? 'bg-purple-100 border-purple-500 text-purple-900'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        {o.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- WAITING LOBBY ---------------- */}
        {screen === 'lobby' && (
          <div className="max-w-3xl mx-auto bg-white/95 rounded-3xl p-6 sm:p-8 shadow-2xl border-b-8 border-emerald-700 text-center mt-6">
            <div className="inline-flex items-center gap-2 bg-amber-100 text-amber-800 px-4 py-1.5 rounded-full font-bold text-sm animate-pulse mb-4">
              <Clock className="w-4 h-4" />
              Waiting for Teacher to Start Game...
            </div>
            <h2 className="font-fredoka font-bold text-3xl text-slate-800">
              Room Code: <span className="text-orange-500 tracking-widest">{roomCode}</span>
            </h2>
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
              {Object.values(roomData?.players || {}).map((p) => (
                <div key={p.id} className="bg-emerald-50 rounded-2xl p-3 border border-emerald-200 flex flex-col items-center">
                  <AnimalAvatar config={p.avatar} size={64} />
                  <div className="font-fredoka font-bold text-slate-800 mt-1 truncate max-w-full">{p.name}</div>
                </div>
              ))}
            </div>
            <button
              onClick={() => setScreen('game')}
              className="mt-6 text-xs font-bold text-slate-400 underline hover:text-slate-600 cursor-pointer"
            >
              Preview Board While Waiting
            </button>
          </div>
        )}

        {/* ---------------- ACTIVE STUDENT GAMEPLAY ---------------- */}
        {screen === 'game' && (
          <div className="space-y-4">
            {/* Student HUD Pills */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-white/90 rounded-2xl p-3 shadow-lg">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                  <AnimalAvatar config={myPlayer?.avatar || avatarConfig} size={32} />
                  <span className="font-fredoka font-bold text-slate-800">{myPlayer?.name || nickname || 'Explorer'}</span>
                </div>
                <div className="bg-amber-100 text-amber-900 font-extrabold px-3 py-1.5 rounded-xl text-sm">
                  Score: {myPlayer?.score || 0}
                </div>
                <div className="bg-sky-100 text-sky-900 font-extrabold px-3 py-1.5 rounded-xl text-sm">
                  Tile: {myPlayer?.tile || 1} / 50
                </div>
                <div className="bg-slate-800 text-white font-mono font-bold px-3 py-1.5 rounded-xl text-sm flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  {formatTime(myPlayer?.completionTimeMs || officialElapsedMs)}
                </div>
              </div>
              <div className="text-xs sm:text-sm font-extrabold">
                {roomData?.pausedAt ? (
                  <span className="text-amber-600">⏸ GAME PAUSED</span>
                ) : isMyTurn ? (
                  <span className="text-emerald-600 animate-pulse">✨ YOUR TURN! Roll the Dice</span>
                ) : (
                  <span className="text-slate-500">
                    Waiting for {roomData?.players?.[currentTurnId]?.name || 'next player'}...
                  </span>
                )}
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-4 items-start">
              {/* Board Area */}
              <div className="lg:col-span-9">
                <GameBoard playersMap={roomData?.players || {}} currentTurnId={currentTurnId} />
              </div>

              {/* Right Sidebar: Dice + Leaderboard */}
              <div className="lg:col-span-3 space-y-4">
                <div className="bg-white/95 rounded-3xl p-4 shadow-xl flex flex-col items-center border-b-4 border-orange-400">
                  <div className="font-fredoka font-bold text-slate-700 mb-2">3D Action Dice</div>
                  <Dice3D
                    value={pendingRoll || roomData?.lastDice || 1}
                    rolling={diceRolling}
                    disabled={!isMyTurn || Boolean(activeQuestion)}
                    onRoll={handleRollDice}
                  />
                </div>

                {/* Live Canopy Leaderboard */}
                <div className="bg-white/95 rounded-3xl p-4 shadow-xl border-b-4 border-emerald-600">
                  <div className="flex items-center gap-2 font-fredoka font-bold text-emerald-800 mb-3">
                    <Trophy className="w-5 h-5 text-amber-500" />
                    <span>Live Canopy Leaderboard</span>
                  </div>
                  <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                    {rankedPlayers.map((p, idx) => (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between p-2 rounded-xl border ${
                          p.id === currentTurnId ? 'bg-amber-50 border-amber-400' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-fredoka font-bold text-xs w-5 text-slate-500">#{idx + 1}</span>
                          <AnimalAvatar config={p.avatar} size={28} />
                          <div className="truncate">
                            <div className="text-xs font-extrabold text-slate-800 truncate">{p.name}</div>
                            <div className="text-[10px] font-bold text-slate-500">Tile {p.tile || 1}/50</div>
                          </div>
                        </div>
                        <div className="font-fredoka font-bold text-sm text-emerald-700">{p.score || 0}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ---------------- TEACHER COMMAND CENTER ---------------- */}
        {screen === 'teacher' && (
          <div className="space-y-4">
            {/* Control Bar */}
            <div className="bg-white/95 rounded-3xl p-4 shadow-xl border-b-4 border-emerald-700 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="bg-orange-100 border-2 border-orange-400 px-4 py-1.5 rounded-2xl">
                  <div className="text-[10px] font-extrabold uppercase text-orange-700">Room Code</div>
                  <div className="font-fredoka font-bold text-2xl tracking-widest text-orange-600 leading-none">{roomCode}</div>
                </div>
                <button
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-700 cursor-pointer"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedLink ? 'Copied!' : 'Copy Student Link'}</span>
                </button>
                <div className="bg-slate-100 px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-emerald-600" />
                  <span>{formatTime(officialElapsedMs)}</span>
                </div>
                <select
                  value={roomData?.endRule || 'first'}
                  onChange={(e) => writeRoom(roomCode, { ...roomData, endRule: e.target.value })}
                  className="text-xs font-bold bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2"
                >
                  <option value="first">End: 1st Player Finishes</option>
                  <option value="all">End: All Players Finish</option>
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {roomData?.status === 'waiting' && (
                  <button
                    onClick={handleStartRace}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow hover:bg-emerald-500 cursor-pointer"
                  >
                    <Play className="w-4 h-4" /> Start Race
                  </button>
                )}
                {roomData?.status === 'playing' && (
                  <>
                    <button
                      onClick={handleTogglePause}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 text-white font-bold text-xs shadow hover:bg-amber-400 cursor-pointer"
                    >
                      {roomData?.pausedAt ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                      {roomData?.pausedAt ? 'Resume' : 'Pause'}
                    </button>
                    <button
                      onClick={handleSkipTurn}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 text-white font-bold text-xs shadow hover:bg-sky-500 cursor-pointer"
                    >
                      <SkipForward className="w-4 h-4" /> Skip Turn
                    </button>
                    <button
                      onClick={handleEndGame}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs shadow hover:bg-rose-500 cursor-pointer"
                    >
                      <Crown className="w-4 h-4" /> End Game
                    </button>
                  </>
                )}
                <button
                  onClick={handleResetGame}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-300 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" /> Reset
                </button>
              </div>
            </div>

            {/* Teacher Tabs */}
            <div className="flex gap-2">
              {[
                { id: 'live', label: 'Tab 1: Live Board & Students', icon: Users },
                { id: 'analytics', label: 'Tab 2: Question Analytics', icon: BarChart3 },
                { id: 'report', label: 'Tab 3: Final Report & CSV', icon: Download },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setTeacherTab(t.id)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl font-bold text-xs sm:text-sm cursor-pointer transition ${
                      teacherTab === t.id
                        ? 'bg-emerald-700 text-white shadow-lg'
                        : 'bg-white/85 text-slate-700 hover:bg-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab 1: Live Board & Student Table */}
            {teacherTab === 'live' && (
              <div className="grid xl:grid-cols-12 gap-4 items-start">
                <div className="xl:col-span-7">
                  <GameBoard playersMap={roomData?.players || {}} currentTurnId={currentTurnId} compact />
                </div>
                <div className="xl:col-span-5 bg-white/95 rounded-3xl p-4 shadow-xl overflow-x-auto">
                  <h3 className="font-fredoka font-bold text-lg text-slate-800 mb-3">
                    Live Student Progress ({rankedPlayers.length})
                  </h3>
                  {rankedPlayers.length === 0 ? (
                    <div className="text-center py-8 text-slate-500 text-sm font-semibold">
                      No students have joined yet. Share Room Code <strong className="text-orange-600">{roomCode}</strong>!
                    </div>
                  ) : (
                    <table className="w-full text-xs text-left">
                      <thead className="text-slate-500 uppercase border-b">
                        <tr>
                          <th className="py-2">#</th>
                          <th className="py-2">Student</th>
                          <th className="py-2">Tile</th>
                          <th className="py-2">Score</th>
                          <th className="py-2">Acc</th>
                          <th className="py-2">Time</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {rankedPlayers.map((p, idx) => {
                          const total = (p.correct || 0) + (p.incorrect || 0);
                          const acc = total > 0 ? Math.round(((p.correct || 0) / total) * 100) : 0;
                          return (
                            <tr key={p.id} className={p.id === currentTurnId ? 'bg-amber-50' : ''}>
                              <td className="py-2 font-bold">{idx + 1}</td>
                              <td className="py-2 flex items-center gap-1.5 font-bold text-slate-800">
                                <AnimalAvatar config={p.avatar} size={24} />
                                <span>{p.name}</span>
                                {p.id === currentTurnId && <span className="text-[9px] bg-amber-400 text-slate-900 px-1 rounded">TURN</span>}
                                {p.tile >= 50 && <span className="text-[9px] bg-emerald-500 text-white px-1 rounded">DONE</span>}
                              </td>
                              <td className="py-2 font-bold">{p.tile || 1}/50</td>
                              <td className="py-2 font-extrabold text-emerald-700">{p.score || 0}</td>
                              <td className="py-2">{acc}%</td>
                              <td className="py-2 font-mono">{formatTime(p.completionTimeMs || officialElapsedMs)}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {/* Tab 2: Question Analytics */}
            {teacherTab === 'analytics' && (
              <div className="bg-white/95 rounded-3xl p-5 shadow-xl space-y-3 max-h-[65vh] overflow-y-auto">
                <h3 className="font-fredoka font-bold text-xl text-slate-800">Question-Level Accuracy Analytics (32 MCQs)</h3>
                {QUESTION_BANK.map((q) => {
                  const st = roomData?.questionStats?.[q.id] || { a: 0, b: 0, c: 0, d: 0, correct: 0, total: 0 };
                  const acc = st.total > 0 ? Math.round((st.correct / st.total) * 100) : null;
                  return (
                    <div key={q.id} className="p-3 rounded-2xl border border-slate-200 bg-slate-50">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-extrabold text-slate-800">
                          Q{q.id}. {q.q}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                            acc === null ? 'bg-slate-200 text-slate-600' : acc < 50 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {acc === null ? 'No responses yet' : `${acc}% Accuracy (${st.correct}/${st.total})`}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-2 text-[10px] font-bold">
                        {['a', 'b', 'c', 'd'].map((letter, idx) => {
                          const cnt = st[letter] || 0;
                          const pct = st.total > 0 ? Math.round((cnt / st.total) * 100) : 0;
                          const isAns = idx === q.answer;
                          return (
                            <div key={letter} className="space-y-1">
                              <div className="flex justify-between">
                                <span className={isAns ? 'text-emerald-700' : 'text-slate-600'}>
                                  {letter.toUpperCase()} {isAns ? '✓' : ''}
                                </span>
                                <span>{cnt}</span>
                              </div>
                              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                                <div
                                  className={`h-full ${isAns ? 'bg-emerald-500' : 'bg-slate-400'}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Tab 3: Final Report & CSV */}
            {teacherTab === 'report' && (
              <div className="bg-white/95 rounded-3xl p-6 shadow-xl space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-fredoka font-bold text-2xl text-slate-800">Final Performance Report</h3>
                  <button
                    onClick={handleExportCSV}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-emerald-600 text-white font-bold text-sm shadow hover:bg-emerald-500 cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> Download CSV Report
                  </button>
                </div>
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="bg-emerald-50 p-4 rounded-2xl border border-emerald-200 text-center">
                    <div className="text-xs font-bold uppercase text-emerald-700">Class Avg Score</div>
                    <div className="font-fredoka font-bold text-3xl text-emerald-800">
                      {rankedPlayers.length > 0
                        ? Math.round(rankedPlayers.reduce((a, b) => a + (b.score || 0), 0) / rankedPlayers.length)
                        : 0}
                    </div>
                  </div>
                  <div className="bg-sky-50 p-4 rounded-2xl border border-sky-200 text-center">
                    <div className="text-xs font-bold uppercase text-sky-700">Completed / Total</div>
                    <div className="font-fredoka font-bold text-3xl text-sky-800">
                      {rankedPlayers.filter((p) => p.tile >= 50).length} / {rankedPlayers.length}
                    </div>
                  </div>
                  <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 text-center">
                    <div className="text-xs font-bold uppercase text-amber-700">Total Race Duration</div>
                    <div className="font-fredoka font-bold text-3xl text-amber-800 font-mono">
                      {formatTime(officialElapsedMs)}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* ---------------- QUIZ QUESTION MODAL ---------------- */}
      {activeQuestion && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 shadow-2xl border-b-8 border-emerald-600">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-extrabold uppercase bg-emerald-100 text-emerald-800 px-3 py-1 rounded-full">
                {activeQuestion.topic} • {activeQuestion.difficulty}
              </span>
              <span className="text-xs font-extrabold bg-orange-100 text-orange-700 px-3 py-1 rounded-full">
                🎲 You rolled: {pendingRoll}
              </span>
            </div>
            <h3 className="font-fredoka font-bold text-xl text-slate-800 mb-4">{activeQuestion.q}</h3>
            <div className="space-y-2.5">
              {activeQuestion.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === activeQuestion.answer;
                let cls = 'bg-slate-50 border-slate-200 hover:bg-emerald-50 hover:border-emerald-400 text-slate-800';
                if (questionSubmitted) {
                  if (isCorrect) cls = 'bg-emerald-100 border-emerald-600 text-emerald-900';
                  else if (isSelected) cls = 'bg-rose-100 border-rose-500 text-rose-900';
                  else cls = 'bg-slate-50 border-slate-200 opacity-60';
                }
                return (
                  <button
                    key={idx}
                    disabled={questionSubmitted}
                    onClick={() => handleSubmitAnswer(idx)}
                    className={`w-full text-left px-4 py-3 rounded-2xl border-2 font-bold text-sm flex items-center justify-between transition cursor-pointer ${cls}`}
                  >
                    <span>
                      {String.fromCharCode(65 + idx)}. {opt}
                    </span>
                    {questionSubmitted && isCorrect && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                    {questionSubmitted && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-rose-600 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {questionSubmitted && (
              <div className="mt-4 p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-xs sm:text-sm text-sky-950">
                <div className="font-extrabold mb-1">
                  {selectedOption === activeQuestion.answer ? '🎉 Correct! +100 pts & moving forward!' : '❌ Incorrect! -50 pts & staying on tile.'}
                </div>
                <p>{activeQuestion.exp}</p>
                <button
                  onClick={handleCloseQuestion}
                  className="mt-3 w-full py-2.5 rounded-xl bg-emerald-600 text-white font-fredoka font-bold text-base hover:bg-emerald-500 cursor-pointer"
                >
                  Continue Adventure
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ---------------- END-OF-GAME PODIUM MODAL ---------------- */}
      {roomData?.status === 'ended' && (screen === 'game' || screen === 'teacher') && (
        <div className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border-b-8 border-amber-500 text-center">
            <Trophy className="w-16 h-16 text-amber-500 mx-auto mb-2 animate-bounce" />
            <h2 className="font-fredoka font-bold text-3xl text-slate-800">EcoQuest Champions!</h2>
            <p className="text-sm font-bold text-slate-500 mb-6">Ranked by Highest Score, then Shortest Completion Time</p>

            {/* Top 3 Podium */}
            <div className="grid grid-cols-3 gap-3 items-end mb-6">
              {[1, 0, 2].map((pos) => {
                const pl = rankedPlayers[pos];
                if (!pl) return <div key={pos} />;
                const heights = { 0: 'bg-amber-100 border-amber-400 py-5', 1: 'bg-slate-100 border-slate-300 py-3', 2: 'bg-orange-100 border-orange-300 py-2' };
                return (
                  <div key={pl.id} className={`rounded-2xl border-2 flex flex-col items-center ${heights[pos]}`}>
                    <span className="font-fredoka font-bold text-lg text-slate-700">#{pos + 1}</span>
                    <AnimalAvatar config={pl.avatar} size={pos === 0 ? 64 : 48} />
                    <div className="font-fredoka font-bold text-sm text-slate-800 mt-1 truncate max-w-full px-1">{pl.name}</div>
                    <div className="text-xs font-extrabold text-emerald-700">{pl.score || 0} pts</div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={() => setScreen('landing')}
              className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-500 text-white font-fredoka font-bold text-base shadow cursor-pointer"
            >
              Return to Home
            </button>
          </div>
        </div>
      )}

      {/* ---------------- RULES DRAWER MODAL ---------------- */}
      {showRules && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setShowRules(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
            <h3 className="font-fredoka font-bold text-2xl text-emerald-800 mb-3">How to Play</h3>
            <ul className="space-y-2 text-sm text-slate-700 font-semibold list-disc pl-5">
              <li>Wait for your turn, then click <strong>ROLL DICE</strong>.</li>
              <li>Answer the Form 2 Science MCQ correctly to earn <strong>+100 points</strong> and move forward!</li>
              <li>Wrong answers deduct <strong>-50 points</strong> (min 0) and you stay on your current tile.</li>
              <li>Land on colored tiles for <strong>Eco Mission (+100)</strong>, <strong>Bonus (+150)</strong>, <strong>Challenge (+200)</strong>, or <strong>Bus (Extra Turn!)</strong>.</li>
              <li>Climb wooden ladders up and watch out for spotted rainforest snakes!</li>
              <li>Winner is ranked by <strong>Highest Total Score</strong> first, then <strong>Shortest Time</strong>.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}