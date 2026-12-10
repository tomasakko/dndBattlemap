import {
  blankSheet,
  initiative,
  passivePerception,
  proficiencyBonus,
  saveBonus,
  signed,
  skillBonus,
} from './sheet';

describe('character sheet rules', () => {
  it('works out the proficiency bonus from the level', () => {
    expect([1, 4, 5, 8, 9, 13, 17, 20].map(proficiencyBonus)).toEqual([2, 2, 3, 3, 4, 5, 6, 6]);
    expect(proficiencyBonus(0)).toBe(2);
    expect(proficiencyBonus(30)).toBe(6);
  });

  it('adds proficiency to saves and skills, twice for expertise', () => {
    const sheet = {
      ...blankSheet('Elara'),
      level: 5,
      abilities: { str: 8, dex: 16, con: 12, int: 18, wis: 13, cha: 10 },
      saves: ['int' as const],
      skills: { arcana: 1 as const, stealth: 2 as const },
    };
    expect(saveBonus(sheet, 'int')).toBe(7);
    expect(saveBonus(sheet, 'str')).toBe(-1);
    expect(skillBonus(sheet, 'arcana')).toBe(7);
    expect(skillBonus(sheet, 'stealth')).toBe(9);
    expect(skillBonus(sheet, 'athletics')).toBe(-1);
    expect(passivePerception(sheet)).toBe(11);
    expect(initiative({ ...sheet, initiativeBonus: 5 })).toBe(8);
  });

  it('writes bonuses with a sign', () => {
    expect([signed(3), signed(0), signed(-2)]).toEqual(['+3', '0', '-2']);
  });
});
