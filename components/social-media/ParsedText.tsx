'use client';

import { Fragment } from 'react';

interface ParsedTextProps {
  text: string;
  className?: string;
  onHashtagClick?: (hashtag: string) => void;
  onMentionClick?: (mention: string) => void;
}

export function ParsedText({ text, className = '', onHashtagClick, onMentionClick }: ParsedTextProps) {
  const parseText = (input: string) => {
    // Regex to match hashtags (#word) and mentions (@username)
    const hashtagRegex = /#(\w+)/g;
    const mentionRegex = /@(\w+(?:\.\w+)?)/g;
    
    const parts: Array<{ type: 'text' | 'hashtag' | 'mention'; value: string }> = [];
    let lastIndex = 0;
    
    // Find all matches (both hashtags and mentions)
    const allMatches: Array<{ index: number; type: 'hashtag' | 'mention'; match: string; value: string }> = [];
    
    // Get hashtag matches
    let match;
    while ((match = hashtagRegex.exec(input)) !== null) {
      allMatches.push({
        index: match.index,
        type: 'hashtag',
        match: match[0],
        value: match[1],
      });
    }
    
    // Get mention matches
    while ((match = mentionRegex.exec(input)) !== null) {
      allMatches.push({
        index: match.index,
        type: 'mention',
        match: match[0],
        value: match[1],
      });
    }
    
    // Sort by index
    allMatches.sort((a, b) => a.index - b.index);
    
    // Build parts array
    allMatches.forEach((item) => {
      // Add text before this match
      if (item.index > lastIndex) {
        parts.push({
          type: 'text',
          value: input.slice(lastIndex, item.index),
        });
      }
      
      // Add the match
      parts.push({
        type: item.type,
        value: item.value,
      });
      
      lastIndex = item.index + item.match.length;
    });
    
    // Add remaining text
    if (lastIndex < input.length) {
      parts.push({
        type: 'text',
        value: input.slice(lastIndex),
      });
    }
    
    return parts;
  };

  const parts = parseText(text);

  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (part.type === 'hashtag') {
          return (
            <button
              key={index}
              onClick={() => onHashtagClick?.(part.value)}
              className="text-blue-600 hover:underline"
            >
              #{part.value}
            </button>
          );
        }
        
        if (part.type === 'mention') {
          return (
            <button
              key={index}
              onClick={() => onMentionClick?.(part.value)}
              className="hover:underline"
            >
              @{part.value}
            </button>
          );
        }
        
        return <Fragment key={index}>{part.value}</Fragment>;
      })}
    </span>
  );
}



