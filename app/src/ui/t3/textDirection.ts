export function textDirection(value:string):'rtl'|'ltr'|'auto'{return /^[\u0590-\u08ff]/.test(value)?'rtl':'auto'}
