import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { GroomerOverview } from './groomer-overview';
import { GroomerService } from '../../service/groomer-service';
import { Groomer } from '../../model/groomer.model';

describe('GroomerOverview', () => {
  let component: GroomerOverview;
  let fixture: ComponentFixture<GroomerOverview>;
  let mockGroomerService: { deleteGroomer: ReturnType<typeof vi.fn> };
  let mockRouter: { navigate: ReturnType<typeof vi.fn> };
  let mockActivatedRoute: Partial<ActivatedRoute>;

  const mockGroomer: Groomer = {
    id: 14,
    firstName: 'Sarah',
    lastName: 'Connor',
    email: 'sarah.connor@example.com',
    phoneNumber: '402-555-0101',
    availability: {} as Groomer['availability'],
    biography: 'Specializes in large breeds and anxious dogs.',
    photo: 'sarah.jpg',
    photoData: 'base64-image-data',
  };

  beforeEach(async () => {
    mockGroomerService = {
      deleteGroomer: vi.fn(),
    };

    mockRouter = {
      navigate: vi.fn(),
    };

    mockActivatedRoute = {};

    await TestBed.configureTestingModule({
      imports: [GroomerOverview],
      providers: [
        { provide: GroomerService, useValue: mockGroomerService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: mockActivatedRoute },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GroomerOverview);
    component = fixture.componentInstance;

    // Set input using its public alias 'groomer'
    fixture.componentRef.setInput('groomer', mockGroomer);
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should bind the aliased groomer input signal to property g', () => {
    fixture.detectChanges();

    expect(component.g()).toEqual(mockGroomer);
  });

  describe('deleteGroomer', () => {
    it('should call groomerService.deleteGroomer with the groomer id and emit delete on success', () => {
      mockGroomerService.deleteGroomer.mockReturnValue(of(void 0));

      const deleteSpy = vi.fn();
      component.delete.subscribe(deleteSpy);

      component.deleteGroomer();

      expect(mockGroomerService.deleteGroomer).toHaveBeenCalledTimes(1);
      expect(mockGroomerService.deleteGroomer).toHaveBeenCalledWith(14);
      expect(deleteSpy).toHaveBeenCalledTimes(1);
    });

    it('should not emit delete if groomerService.deleteGroomer fails', () => {
      mockGroomerService.deleteGroomer.mockReturnValue(
        throwError(() => new Error('Delete failed'))
      );

      const deleteSpy = vi.fn();
      component.delete.subscribe(deleteSpy);

      expect(() => component.deleteGroomer()).not.toThrow();
      expect(mockGroomerService.deleteGroomer).toHaveBeenCalledWith(14);
      expect(deleteSpy).not.toHaveBeenCalled();
    });
  });

  describe('editGroomer', () => {
    it('should navigate to relative "./edit" route passing the groomer id in router state', () => {
      component.editGroomer();

      expect(mockRouter.navigate).toHaveBeenCalledTimes(1);
      expect(mockRouter.navigate).toHaveBeenCalledWith(['./edit'], {
        state: { id: 14 },
        relativeTo: mockActivatedRoute,
      });
    });
  });
});