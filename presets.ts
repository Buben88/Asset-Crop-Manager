import type { PresetFormat } from './types';

export const socialPresets: Record<string, PresetFormat[]> = {
  "Facebook": [
    {
      name: 'Feed Post - Square',
      width: 1080,
      height: 1080,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Feed Post - Portrait',
      width: 1080,
      height: 1350,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Stories',
      width: 1080,
      height: 1920,
      safeArea: { top: 250, right: 0, bottom: 250, left: 0, unit: 'px' },
    },
    {
      name: 'Reels',
      width: 1080,
      height: 1920,
      safeArea: { top: 220, right: 0, bottom: 420, left: 0, unit: 'px' },
    },
    {
      name: 'Cover Photo',
      width: 851,
      height: 315,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Video - Landscape',
      width: 1280,
      height: 720,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
  ],
  "Instagram": [
    {
      name: 'Feed Post - Square',
      width: 1080,
      height: 1080,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Feed Post - Portrait',
      width: 1080,
      height: 1350,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Feed Post - Landscape',
      width: 1080,
      height: 608,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Stories',
      width: 1080,
      height: 1920,
      safeArea: { top: 250, right: 0, bottom: 250, left: 0, unit: 'px' },
    },
    {
      name: 'Reels',
      width: 1080,
      height: 1920,
      safeArea: { top: 150, right: 120, bottom: 360, left: 120, unit: 'px' },
    },
    {
      name: 'Reels - Boosted/Ads',
      width: 1080,
      height: 1920,
      safeArea: { top: 220, right: 0, bottom: 420, left: 0, unit: 'px' },
    },
  ],
  "LinkedIn": [
    {
      name: 'Video - Landscape',
      width: 1280,
      height: 720,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Video - Portrait',
      width: 720,
      height: 1280,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Video - Square',
      width: 720,
      height: 720,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Stories Video',
      width: 1080,
      height: 1920,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
  ],
  "Pinterest": [
    {
      name: 'Image Pin - Standard',
      width: 1000,
      height: 1500,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Video Pin - Vertical',
      width: 1080,
      height: 1920,
      safeArea: { top: 270, right: 195, bottom: 790, left: 65, unit: 'px' },
    },
    {
      name: 'Video Pin - Standard Vertical',
      width: 1000,
      height: 1500,
      safeArea: { top: 200, right: 130, bottom: 395, left: 43, unit: 'px' },
    },
    {
      name: 'Video Pin - Square',
      width: 600,
      height: 600,
      safeArea: { top: 60, right: 60, bottom: 60, left: 60, unit: 'px' },
    },
  ],
  "Snapchat": [
    {
      name: 'Single Image/Video',
      width: 1080,
      height: 1920,
      safeArea: { top: 150, right: 54, bottom: 150, left: 54, unit: 'px' },
    },
    {
      name: 'Single Image/Video + Webview',
      width: 1080,
      height: 1920,
      safeArea: { top: 150, right: 54, bottom: 330, left: 54, unit: 'px' },
    },
    {
      name: 'Spotlight - Standard',
      width: 1080,
      height: 1920,
      safeArea: { top: 150, right: 0, bottom: 360, left: 0, unit: 'px' },
    },
    {
      name: 'Collections/DPA',
      width: 1080,
      height: 1920,
      safeArea: { top: 150, right: 54, bottom: 450, left: 54, unit: 'px' },
    },
    {
      name: 'Spotlight - Collections',
      width: 1080,
      height: 1920,
      safeArea: { top: 150, right: 0, bottom: 516, left: 0, unit: 'px' },
    },
  ],
  "Telegram": [
    {
      name: 'Video - Portrait',
      width: 1080,
      height: 1920,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Video - Landscape',
      width: 1920,
      height: 1080,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
  ],
  "TikTok": [
    {
      name: 'Video - Vertical Full Screen',
      width: 1080,
      height: 1920,
      safeArea: { top: 108, right: 120, bottom: 320, left: 60, unit: 'px' },
    },
    {
      name: 'Video - Square',
      width: 640,
      height: 640,
      safeArea: { top: 64, right: 64, bottom: 64, left: 64, unit: 'px' },
    },
    {
      name: 'Video - Horizontal',
      width: 960,
      height: 540,
      safeArea: { top: 54, right: 96, bottom: 54, left: 96, unit: 'px' },
    },
    {
      name: 'Ads - In-Feed (High Res)',
      width: 1080,
      height: 1920,
      safeArea: { top: 131, right: 120, bottom: 367, left: 120, unit: 'px' },
    },
  ],
  "WhatsApp": [
    {
      name: 'Status Video - Full HD',
      width: 1080,
      height: 1920,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Status Video - HD',
      width: 720,
      height: 1280,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Status Video - SD',
      width: 480,
      height: 854,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
  ],
  "X (Twitter)": [
    {
      name: 'Video - Landscape',
      width: 1280,
      height: 720,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Video - Portrait',
      width: 720,
      height: 1280,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Video - Square',
      width: 720,
      height: 720,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
  ],
  "YouTube": [
    {
      name: 'Video - 1080p',
      width: 1920,
      height: 1080,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Video - 4K',
      width: 3840,
      height: 2160,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Video - 720p',
      width: 1280,
      height: 720,
      safeArea: { top: 0, right: 0, bottom: 0, left: 0, unit: 'px' },
    },
    {
      name: 'Shorts',
      width: 1080,
      height: 1920,
      safeArea: { top: 288, right: 192, bottom: 672, left: 48, unit: 'px' },
    },
    {
      name: 'Shorts - Alternative Safe Zone',
      width: 1080,
      height: 1920,
      safeArea: { top: 380, right: 120, bottom: 380, left: 60, unit: 'px' },
    },
  ]
};

export const bannerPresets: Record<string, PresetFormat[]> = {
  "Common": [
    { name: 'Large Rectangle', width: 336, height: 280, safeArea: { top: 15, right: 15, bottom: 15, left: 15, unit: 'px' } },
    { name: 'Medium Rectangle', width: 300, height: 250, safeArea: { top: 15, right: 15, bottom: 15, left: 15, unit: 'px' } },
    { name: 'Small Square', width: 200, height: 200, safeArea: { top: 12, right: 12, bottom: 12, left: 12, unit: 'px' } },
    { name: 'Square', width: 250, height: 250, safeArea: { top: 15, right: 15, bottom: 15, left: 15, unit: 'px' } },
    { name: 'Vertical Rectangle', width: 240, height: 133, safeArea: { top: 10, right: 12, bottom: 10, left: 12, unit: 'px' } },
    { name: 'Responsive Ad - Landscape', width: 1200, height: 628, safeArea: { top: 60, right: 100, bottom: 60, left: 100, unit: 'px' } },
    { name: 'Responsive Ad - Square', width: 1200, height: 1200, safeArea: { top: 60, right: 100, bottom: 60, left: 100, unit: 'px' } },
    { name: 'Responsive Ad - Portrait', width: 960, height: 1200, safeArea: { top: 48, right: 80, bottom: 48, left: 80, unit: 'px' } },
  ],
  "Desktop": [
    { name: 'Billboard', width: 970, height: 250, safeArea: { top: 20, right: 20, bottom: 20, left: 20, unit: 'px' } },
    { name: 'Wide Leaderboard', width: 970, height: 90, safeArea: { top: 10, right: 15, bottom: 10, left: 15, unit: 'px' } },
    { name: 'Leaderboard', width: 728, height: 90, safeArea: { top: 10, right: 15, bottom: 10, left: 15, unit: 'px' } },
    { name: 'Full Banner', width: 468, height: 60, safeArea: { top: 8, right: 10, bottom: 8, left: 10, unit: 'px' } },
    { name: 'Half-Page Ad', width: 300, height: 600, safeArea: { top: 20, right: 15, bottom: 20, left: 15, unit: 'px' } },
    { name: 'Wide Skyscraper', width: 160, height: 600, safeArea: { top: 20, right: 10, bottom: 20, left: 10, unit: 'px' } },
    { name: 'Skyscraper', width: 120, height: 600, safeArea: { top: 20, right: 8, bottom: 20, left: 8, unit: 'px' } },
    { name: 'Portrait', width: 300, height: 1050, safeArea: { top: 25, right: 15, bottom: 25, left: 15, unit: 'px' } },
    { name: 'Button 1', width: 120, height: 90, safeArea: { top: 8, right: 8, bottom: 8, left: 8, unit: 'px' } },
    { name: 'Button 2', width: 120, height: 60, safeArea: { top: 6, right: 8, bottom: 6, left: 8, unit: 'px' } },
    { name: 'Micro Bar', width: 88, height: 31, safeArea: { top: 4, right: 6, bottom: 4, left: 6, unit: 'px' } },
    { name: 'Video Overlay (468x60)', width: 468, height: 60, safeArea: { top: 8, right: 10, bottom: 8, left: 10, unit: 'px' } },
    { name: 'Video Overlay (728x90)', width: 728, height: 90, safeArea: { top: 10, right: 15, bottom: 10, left: 15, unit: 'px' } },
    { name: 'Pushdown Banner', width: 970, height: 90, safeArea: { top: 20, right: 20, bottom: 20, left: 20, unit: 'px' } },
    { name: 'Sticky Banner', width: 970, height: 90, safeArea: { top: 10, right: 15, bottom: 10, left: 15, unit: 'px' } },
    { name: 'Hero Image Banner', width: 1920, height: 400, safeArea: { top: 40, right: 80, bottom: 40, left: 80, unit: 'px' } },
    { name: 'Billboard Extended', width: 970, height: 600, safeArea: { top: 30, right: 30, bottom: 30, left: 30, unit: 'px' } },
  ],
  "Mobile": [
    { name: 'Mobile Leaderboard', width: 320, height: 50, safeArea: { top: 6, right: 8, bottom: 6, left: 8, unit: 'px' } },
    { name: 'Mobile Leaderboard (Alt)', width: 300, height: 50, safeArea: { top: 6, right: 8, bottom: 6, left: 8, unit: 'px' } },
    { name: 'Large Mobile Banner', width: 320, height: 100, safeArea: { top: 10, right: 10, bottom: 10, left: 10, unit: 'px' } },
    { name: 'Mobile Medium Rectangle', width: 300, height: 250, safeArea: { top: 15, right: 15, bottom: 15, left: 15, unit: 'px' } },
    { name: 'Mobile Portrait', width: 320, height: 480, safeArea: { top: 20, right: 15, bottom: 20, left: 15, unit: 'px' } },
    { name: 'Mobile Portrait Extended', width: 300, height: 1050, safeArea: { top: 25, right: 15, bottom: 25, left: 15, unit: 'px' } },
    { name: 'Mobile Interstitial (iPhone)', width: 750, height: 1334, safeArea: { top: 40, right: 30, bottom: 40, left: 30, unit: 'px' } },
    { name: 'Mobile Interstitial (Android)', width: 1080, height: 1920, safeArea: { top: 60, right: 50, bottom: 60, left: 50, unit: 'px' } },
    { name: 'Mobile Interstitial (Standard)', width: 640, height: 1136, safeArea: { top: 35, right: 28, bottom: 35, left: 28, unit: 'px' } },
  ],
  "Tablet": [
    { name: 'Tablet Portrait', width: 768, height: 1024, safeArea: { top: 30, right: 25, bottom: 30, left: 25, unit: 'px' } },
    { name: 'Tablet Landscape', width: 1024, height: 768, safeArea: { top: 30, right: 30, bottom: 30, left: 30, unit: 'px' } },
  ],
  "Feature Phone": [
    { name: 'Feature Phone Small Banner', width: 120, height: 20, safeArea: { top: 3, right: 4, bottom: 3, left: 4, unit: 'px' } },
    { name: 'Feature Phone Medium Banner', width: 168, height: 28, safeArea: { top: 4, right: 6, bottom: 4, left: 6, unit: 'px' } },
    { name: 'Feature Phone Large Banner', width: 216, height: 36, safeArea: { top: 5, right: 8, bottom: 5, left: 8, unit: 'px' } },
  ]
};