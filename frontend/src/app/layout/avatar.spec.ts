import { TestBed } from '@angular/core/testing';
import { Avatar } from './avatar';

describe('Avatar', () => {
  async function render(name: string): Promise<string> {
    const fixture = TestBed.createComponent(Avatar);
    fixture.componentRef.setInput('name', name);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).textContent?.trim() ?? '';
  }

  it('shows the first letter of the name in upper case', async () => {
    expect(await render('maya tester')).toBe('M');
  });

  it('ignores leading spaces and keeps accented letters', async () => {
    expect(await render('  émile')).toBe('É');
  });
});
