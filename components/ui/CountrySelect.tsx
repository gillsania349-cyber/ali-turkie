'use client';

import { useState, useRef, useEffect } from 'react';
import countries from 'i18n-iso-countries';
import enLocale from 'i18n-iso-countries/langs/en.json';

// Register the locale
countries.registerLocale(enLocale);

interface CountrySelectProps {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  className?: string;
  placeholder?: string;
}

export default function CountrySelect({
  value,
  onChange,
  required = false,
  className = '',
  placeholder = 'Select a country',
}: CountrySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Mapping for countries with different common English names vs official names
  const countryNameOverrides: Record<string, string> = {
    TR: 'Turkey', // Official: Türkiye
    MK: 'North Macedonia', // Official: Republic of North Macedonia
    CD: 'Congo (DRC)', // Official: Democratic Republic of the Congo
    CG: 'Congo', // Official: Republic of the Congo
    VA: 'Vatican City', // Official: Vatican City State
    BO: 'Bolivia', // Official: Plurinational State of Bolivia
    IR: 'Iran', // Official: Islamic Republic of Iran
    KP: 'North Korea', // Official: Democratic People's Republic of Korea
    KR: 'South Korea', // Official: Republic of Korea
    LA: 'Laos', // Official: Lao People's Democratic Republic
    MD: 'Moldova', // Official: Republic of Moldova
    RU: 'Russia', // Official: Russian Federation
    SY: 'Syria', // Official: Syrian Arab Republic
    VE: 'Venezuela', // Official: Bolivarian Republic of Venezuela
    GB: 'United Kingdom', // Official: United Kingdom of Great Britain and Northern Ireland
    US: 'United States', // Official: United States of America
  };

  // Get all countries using official names, then apply common name overrides
  const allCountries = Object.entries(countries.getNames('en', { select: 'official' }))
    .map(([code, name]) => ({
      code,
      name: (countryNameOverrides[code] || name) as string,
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));

  // Filter countries based on search query
  const filteredCountries = allCountries.filter((country) =>
    country.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Get selected country - handle both code (for backward compatibility) and name
  const selectedCountry = allCountries.find((c) => c.name === value) || allCountries.find((c) => c.code === value);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleSelect = (countryName: string) => {
    // Store the full country name instead of code
    onChange(countryName);
    setIsOpen(false);
    setSearchQuery('');
  };

  return (
    <div ref={dropdownRef} className={`relative ${className}`}>
      {/* Dropdown Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full h-11 px-4 border border-gray-200 rounded-lg text-left text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent transition-all flex items-center justify-between ${
          !selectedCountry ? 'text-[#94A3B8]' : ''
        }`}
      >
        <span>{selectedCountry ? selectedCountry.name : (value || placeholder)}</span>
        <svg
          className={`w-5 h-5 text-[#64748B] transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Hidden input for form validation */}
      <input
        type="hidden"
        name="country"
        value={value}
        required={required}
        readOnly
      />

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-64 overflow-hidden flex flex-col">
          {/* Search Input */}
          <div className="p-2 border-b border-gray-200">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search countries..."
              className="w-full h-9 px-3 border border-gray-200 rounded-lg text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              autoFocus
            />
          </div>

          {/* Countries List */}
          <div className="overflow-y-auto max-h-56">
            {filteredCountries.length > 0 ? (
              <ul className="py-1">
                {filteredCountries.map((country) => (
                  <li key={country.code}>
                    <button
                      type="button"
                      onClick={() => handleSelect(country.name)}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-[#FAFAFA] transition-colors ${
                        value === country.name || (selectedCountry && value === country.code)
                          ? 'bg-[#FAFAFA] text-[#18181B] font-medium'
                          : 'text-[#0F172A]'
                      }`}
                    >
                      {country.name}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="px-4 py-3 text-sm text-[#64748B] text-center">
                No countries found
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

