'use client';
import { useState, useEffect } from 'react';
import { getPricingForTime } from '@/lib/pricing';

export default function PriceSlider({ onChange, initialValue }: { onChange: (price: number) => void, initialValue: number }) {
  const [price, setPrice] = useState(initialValue);
  const [rules, setRules] = useState<{ min: number, suggested: number, max: number }>({ min: 20, suggested: 25, max: 50 });
  
  useEffect(() => {
    setRules(getPricingForTime(new Date().getHours()));
    const interval = setInterval(() => {
      setRules(getPricingForTime(new Date().getHours()));
    }, 60000);
    return () => clearInterval(interval);
  }, []);
  
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseInt(e.target.value);
    setPrice(val);
    onChange(val);
  };

  return (
    <div>
      <div className="flex justify-between items-baseline mb-2">
        <label htmlFor="delivery-fee" className="text-sm font-semibold">Delivery fee</label>
        <span className="text-2xl font-bold">₹{price}</span>
      </div>

      <input
        id="delivery-fee"
        type="range"
        min={rules.min}
        max={rules.max}
        step={5}
        value={price}
        onChange={handleChange}
        className="w-full cursor-pointer accent-black"
      />

      <div className="flex justify-between text-xs text-neutral-600 mt-1">
        <span>₹{rules.min}</span>
        <span>₹{rules.suggested} is usual right now</span>
        <span>₹{rules.max}</span>
      </div>
    </div>
  );
}
