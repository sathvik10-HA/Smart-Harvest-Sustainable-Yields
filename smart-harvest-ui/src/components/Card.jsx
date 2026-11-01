import React from 'react';

/**
 * Reusable Card Component
 * Rounded 16-24px, soft shadow, smooth hover transition.
 */
export default function Card({ 
  children, 
  className = '', 
  hoverEffect = true, 
  onClick, 
  padding = 'p-6',
  as: Component = 'div',
  ...props 
}) {
  return (
    <Component
      onClick={onClick}
      className={`
        bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.06)]
        ${hoverEffect ? 'transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_28px_-6px_rgba(27,94,32,0.12)] hover:border-[#4CAF50]/30' : ''}
        ${padding}
        ${className}
      `}
      {...props}
    >
      {children}
    </Component>
  );
}
