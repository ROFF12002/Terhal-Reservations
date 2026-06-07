import { describe, it, expect } from 'vitest';

describe('groupRoomsByType', () => {
  const groupRoomsByType = (rooms: any[]) => {
    const groupedRooms = new Map<string, any>();
    rooms.forEach(room => {
      const key = `${room.type}|${room.pricePerNight}|${room.meal}|${room.view || 'no-view'}`;
      if (groupedRooms.has(key)) {
        const existing = groupedRooms.get(key);
        existing.quantity = (existing.quantity || 1) + 1;
      } else {
        groupedRooms.set(key, { ...room, quantity: 1 });
      }
    });
    return Array.from(groupedRooms.values());
  };

  it('should group identical rooms together', () => {
    const rooms = [
      { type: 'مفردة', pricePerNight: 100, meal: 'فطار', view: 'بحر' },
      { type: 'مفردة', pricePerNight: 100, meal: 'فطار', view: 'بحر' },
      { type: 'مفردة', pricePerNight: 100, meal: 'فطار', view: 'بحر' },
    ];
    
    const result = groupRoomsByType(rooms);
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(3);
    expect(result[0].type).toBe('مفردة');
  });

  it('should keep different rooms separate', () => {
    const rooms = [
      { type: 'مفردة', pricePerNight: 100, meal: 'فطار', view: 'بحر' },
      { type: 'ثنائية', pricePerNight: 150, meal: 'كامل', view: 'حديقة' },
    ];
    
    const result = groupRoomsByType(rooms);
    expect(result).toHaveLength(2);
    expect(result[0].quantity).toBe(1);
    expect(result[1].quantity).toBe(1);
  });

  it('should handle rooms without view as no-view', () => {
    const rooms = [
      { type: 'مفردة', pricePerNight: 100, meal: 'فطار', view: undefined },
      { type: 'مفردة', pricePerNight: 100, meal: 'فطار', view: null },
    ];
    
    const result = groupRoomsByType(rooms);
    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(2);
  });

  it('should distinguish by price', () => {
    const rooms = [
      { type: 'مفردة', pricePerNight: 100, meal: 'فطار', view: 'بحر' },
      { type: 'مفردة', pricePerNight: 150, meal: 'فطار', view: 'بحر' },
    ];
    
    const result = groupRoomsByType(rooms);
    expect(result).toHaveLength(2);
  });

  it('should distinguish by meal type', () => {
    const rooms = [
      { type: 'مفردة', pricePerNight: 100, meal: 'فطار', view: 'بحر' },
      { type: 'مفردة', pricePerNight: 100, meal: 'كامل', view: 'بحر' },
    ];
    
    const result = groupRoomsByType(rooms);
    expect(result).toHaveLength(2);
  });

  it('should distinguish by view', () => {
    const rooms = [
      { type: 'مفردة', pricePerNight: 100, meal: 'فطار', view: 'بحر' },
      { type: 'مفردة', pricePerNight: 100, meal: 'فطار', view: 'حديقة' },
    ];
    
    const result = groupRoomsByType(rooms);
    expect(result).toHaveLength(2);
  });
});
