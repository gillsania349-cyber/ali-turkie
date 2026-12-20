export function categoryIcon(name: string) {
  const value = name.toLowerCase();
  if (value.includes('fashion') || value.includes('giyim') || value.includes('moda')) return 'checkroom';
  if (value.includes('electron')) return 'smartphone';
  if (value.includes('home') || value.includes('furniture') || value.includes('mobilya')) return 'chair';
  if (value.includes('beauty') || value.includes('kozmet') || value.includes('cosmetic')) return 'spa';
  if (value.includes('sport') || value.includes('outdoor') || value.includes('spor')) return 'sports_soccer';
  if (value.includes('food') || value.includes('beverage') || value.includes('gıda') || value.includes('gida')) return 'restaurant';
  if (value.includes('book') || value.includes('media') || value.includes('kitap')) return 'menu_book';
  if (value.includes('foot') || value.includes('shoe') || value.includes('ayakk')) return 'steps';
  if (value.includes('baby') || value.includes('toy') || value.includes('bebek')) return 'child_care';
  if (value.includes('auto') || value.includes('garden') || value.includes('hardware')) return 'directions_car';
  if (value.includes('pet')) return 'pets';
  if (value.includes('office') || value.includes('station')) return 'work';
  return 'redeem';
}
