const fs = require('fs');
const file = 'src/components/BookingForm.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace useEffect
const oldEffect = \useEffect(() => {
    const hotelsMap = new globalThis.Map<string, SuggestedHotel>();
    
    getSupplierBookings()
      .filter((b: any) => b.status !== 'cancelled')
      .forEach((b: any) => {
        b.hotels?.forEach((hotelObj: any) => {
          const hName = hotelObj.hotelName?.trim();
          if (!hName) return; // Skip if no hotel name exists
          
          const cty = hotelObj.city?.trim() || '';
          const ctry = hotelObj.country?.trim() || '';
          // Create a unique key using hotel + city + country
          const key = \\|\|\\;
          
          if (!hotelsMap.has(key)) {
            let displayName = hName;
            if (cty) displayName += \ - \\;
            if (ctry) displayName += \° \\;
            
            hotelsMap.set(key, {
              id: key,
              hotelName: hName,
              city: cty,
              country: ctry,
              displayName,
              suppliers: b.supplierName ? [b.supplierName] : []
            });
          } else {
            const existing = hotelsMap.get(key)!;
            if (b.supplierName && !existing.suppliers.includes(b.supplierName)) {
              existing.suppliers.push(b.supplierName);
            }
          }
        });
      });
      
    setSuggestedHotels(Array.from(hotelsMap.values()));
  }, []);\;

const newEffect = \useEffect(() => {
    const hotelsMap = new globalThis.Map<string, SuggestedHotel>();
    const hiddenHotels = JSON.parse(localStorage.getItem('hiddenManualHotels') || '[]');
    
    getBookings()
      .filter((b: any) => b.hotelName && b.status !== 'cancelled')
      .forEach((b: any) => {
        const hName = b.hotelName?.trim();
        if (!hName) return; 
        
        const cty = b.city?.trim() || '';
        const ctry = b.country?.trim() || '';
        const key = \\|\|\\;
        
        if (!hiddenHotels.includes(key) && !hotelsMap.has(key)) {
          let displayName = hName;
          if (cty) displayName += \ - \\;
          if (ctry) displayName += \° \\;
          
          hotelsMap.set(key, {
            id: key,
            hotelName: hName,
            city: cty,
            country: ctry,
            displayName,
            suppliers: []
          });
        }
      });
      
    setSuggestedHotels(Array.from(hotelsMap.values()));
  }, []);

  const deleteSuggestedHotel = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const hidden = JSON.parse(localStorage.getItem('hiddenManualHotels') || '[]');
    if (!hidden.includes(id)) {
      hidden.push(id);
      localStorage.setItem('hiddenManualHotels', JSON.stringify(hidden));
    }
    setSuggestedHotels(prev => prev.filter(h => h.id !== id));
  };\;

content = content.replace(oldEffect, newEffect);

// Add Trash2 to imports if not there
if (content.includes('Trash2') && !content.includes('Trash2,')) {
    // Already there
}

// Replace dropdown
const oldDropdown = \<div
                          key={h.id}
                          className="p-3 hover:bg-muted cursor-pointer text-sm border-b last:border-b-0"
                          onMouseDown={() => {
                            setHotelName(h.hotelName);
                            setCity(h.city);
                            setCountry(h.country);
                            setShowHotelDropdown(false);
                          }}
                        >
                          <div className="font-semibold text-primary">{h.displayName}</div>
                          {h.suppliers.length > 0 && (
                            <div className="text-xs text-muted-foreground mt-1">«·„Ê—œÌ‰: {h.suppliers.join('° ')}</div>
                          )}
                        </div>\;

const newDropdown = \<div
                          key={h.id}
                          className="p-3 hover:bg-muted cursor-pointer text-sm border-b last:border-b-0 flex justify-between items-center"
                          onMouseDown={() => {
                            setHotelName(h.hotelName);
                            setCity(h.city);
                            setCountry(h.country);
                            setShowHotelDropdown(false);
                          }}
                        >
                          <div>
                            <div className="font-semibold text-primary">{h.displayName}</div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:bg-destructive hover:text-white"
                            onMouseDown={(e) => deleteSuggestedHotel(e as any, h.id)}
                            title="Õ–› „‰ «·„ﬁ —Õ« "
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>\;

content = content.replace(oldDropdown, newDropdown);

// Replace no match string (handle both english array and potential unicode double encodings just in case, but it's UTF-8 now)
content = content.replace('·«  ÊÃœ ›‰«œﬁ „Ê—œÌ‰ „ÿ«»ﬁ… (”Ì „ «œ—«ÃÂ ﬂ›‰œﬁ ÃœÌœ)', '·«  ÊÃœ ›‰«œﬁ „ÿ«»ﬁ… (”Ì „ ≈œ—«ÃÂ ﬂ›‰œﬁ ÃœÌœ)');

fs.writeFileSync(file, content);
console.log('Script patched successfully!');
