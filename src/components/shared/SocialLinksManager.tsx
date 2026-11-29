import React, { useState } from 'react';
import { 
  Facebook, Instagram, Twitter, Youtube, Linkedin, MessageCircle, 
  Phone, Send, ShoppingBag, ShoppingCart, Globe, X, Plus 
} from 'lucide-react';

// --- SOCIAL LINK HELPER ---
export const getSocialPlatform = (url: string): { name: string; icon: any; color: string; bgColor: string } => {
  const lowerUrl = url.toLowerCase();
  if (lowerUrl.includes('facebook.com') || lowerUrl.includes('fb.com') || lowerUrl.includes('fb.me')) {
    return { name: 'Facebook', icon: Facebook, color: 'text-white', bgColor: 'bg-[#1877F2]' };
  }
  if (lowerUrl.includes('instagram.com')) {
    return { name: 'Instagram', icon: Instagram, color: 'text-white', bgColor: 'bg-gradient-to-br from-[#833AB4] via-[#FD1D1D] to-[#F77737]' };
  }
  if (lowerUrl.includes('twitter.com') || lowerUrl.includes('x.com')) {
    return { name: 'X/Twitter', icon: Twitter, color: 'text-white', bgColor: 'bg-black' };
  }
  if (lowerUrl.includes('tiktok.com')) {
    return { name: 'TikTok', icon: () => <span className="font-bold text-xs">TT</span>, color: 'text-white', bgColor: 'bg-black' };
  }
  if (lowerUrl.includes('youtube.com') || lowerUrl.includes('youtu.be')) {
    return { name: 'YouTube', icon: Youtube, color: 'text-white', bgColor: 'bg-[#FF0000]' };
  }
  if (lowerUrl.includes('linkedin.com')) {
    return { name: 'LinkedIn', icon: Linkedin, color: 'text-white', bgColor: 'bg-[#0A66C2]' };
  }
  if (lowerUrl.includes('messenger.com') || lowerUrl.includes('m.me')) {
    return { name: 'Messenger', icon: MessageCircle, color: 'text-white', bgColor: 'bg-gradient-to-br from-[#00B2FF] to-[#006AFF]' };
  }
  if (lowerUrl.includes('viber.com')) {
    return { name: 'Viber', icon: Phone, color: 'text-white', bgColor: 'bg-[#7360F2]' };
  }
  if (lowerUrl.includes('telegram.org') || lowerUrl.includes('t.me')) {
    return { name: 'Telegram', icon: Send, color: 'text-white', bgColor: 'bg-[#0088CC]' };
  }
  if (lowerUrl.includes('shopee')) {
    return { name: 'Shopee', icon: ShoppingBag, color: 'text-white', bgColor: 'bg-[#EE4D2D]' };
  }
  if (lowerUrl.includes('lazada')) {
    return { name: 'Lazada', icon: ShoppingCart, color: 'text-white', bgColor: 'bg-[#0F146D]' };
  }
  return { name: 'Website', icon: Globe, color: 'text-white', bgColor: 'bg-gray-600' };
};

export const SocialLinkButton = ({ url, size = 'md' }: { url: string; size?: 'sm' | 'md' | 'lg' }) => {
  const platform = getSocialPlatform(url);
  const Icon = platform.icon;
  const sizeClasses = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-11 h-11'
  };
  const iconSizes = { sm: 14, md: 18, lg: 22 };
  
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      title={platform.name}
      className={`${sizeClasses[size]} ${platform.bgColor} ${platform.color} rounded-xl flex items-center justify-center hover:opacity-80 transition-all hover:scale-110 shadow-md`}
    >
      <Icon size={iconSizes[size]} />
    </a>
  );
};

export const SocialLinksManager = ({ 
  links, 
  onChange, 
  maxLinks = 10 
}: { 
  links: string[]; 
  onChange: (links: string[]) => void; 
  maxLinks?: number 
}) => {
  const [newLink, setNewLink] = useState('');
  const safeLinks = links || [];
  
  const addLink = () => {
    if (newLink.trim() && safeLinks.length < maxLinks) {
      // Validate URL format
      let url = newLink.trim();
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = 'https://' + url;
      }
      onChange([...safeLinks, url]);
      setNewLink('');
    }
  };
  
  const removeLink = (index: number) => {
    onChange(safeLinks.filter((_, i) => i !== index));
  };
  
  return (
    <div className="space-y-3">
      {/* Existing Links */}
      {safeLinks.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {safeLinks.map((link, idx) => {
            const platform = getSocialPlatform(link);
            const Icon = platform.icon;
            return (
              <div 
                key={idx} 
                className={`flex items-center gap-2 px-3 py-1.5 ${platform.bgColor} ${platform.color} rounded-xl text-sm group`}
              >
                <Icon size={16} />
                <span className="max-w-[120px] truncate">{platform.name}</span>
                <button
                  type="button"
                  onClick={() => removeLink(idx)}
                  className="ml-1 opacity-60 hover:opacity-100 transition-opacity"
                >
                  <X size={14} />
                </button>
              </div>
            );
          })}
        </div>
      )}
      
      {/* Add New Link */}
      {safeLinks.length < maxLinks && (
        <div className="flex gap-2">
          <input
            type="url"
            value={newLink}
            onChange={(e) => setNewLink(e.target.value)}
            placeholder="Paste social media link..."
            className="flex-1 px-3 py-2 text-sm border border-gray-200 dark:border-gray-700 rounded-xl bg-white dark:bg-gray-800 focus:ring-2 focus:ring-emerald-500 outline-none"
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addLink())}
          />
          <button
            type="button"
            onClick={addLink}
            disabled={!newLink.trim()}
            className="px-3 py-2 bg-emerald-500 text-white rounded-xl hover:bg-emerald-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
          >
            <Plus size={16} />
          </button>
        </div>
      )}
      
      <p className="text-[10px] text-gray-400">
        Supported: Facebook, Instagram, TikTok, YouTube, Messenger, Viber, Telegram, Shopee, Lazada, etc.
      </p>
    </div>
  );
};
