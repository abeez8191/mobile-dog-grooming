import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { NoteView } from './note-view';
import { Note } from 'src/app/customer/model/customer.model';
import { DataStore } from 'src/app/data-store/data-store';
import { NoteService } from 'src/app/note/service/note-service';

describe('NoteView', () => {
  let component: NoteView;
  let fixture: ComponentFixture<NoteView>;
  let mockNoteService: {
    addNote: ReturnType<typeof vi.fn>;
    updateNote: ReturnType<typeof vi.fn>;
    deleteService: ReturnType<typeof vi.fn>;
  };
  let mockDataStore: {
    groomerId: ReturnType<typeof signal<number | undefined>>;
  };

  const mockNotes: Note[] = [
    {
      id: 101,
      message: 'Sensitive around paws',
      dog_id: 5,
      groomer: { id: 1, firstName: 'Jane', lastName: 'Doe' },
    },
    {
      id: 102,
      message: 'Prefers warm water',
      dog_id: 5,
      groomer: { id: 2, firstName: 'John', lastName: 'Smith' },
    },
  ];

  beforeEach(async () => {
    mockNoteService = {
      addNote: vi.fn(),
      updateNote: vi.fn(),
      deleteService: vi.fn(),
    };

    mockDataStore = {
      groomerId: signal(42),
    };

    await TestBed.configureTestingModule({
      imports: [NoteView],
      providers: [
        { provide: NoteService, useValue: mockNoteService },
        { provide: DataStore, useValue: mockDataStore },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NoteView);
    component = fixture.componentInstance;

    // Set required inputs (note the alias 'notes' for notesInput)
    fixture.componentRef.setInput('notes', [...mockNotes]);
    fixture.componentRef.setInput('dogId', 5);
  });

  it('should create the component', () => {
    expect(component).toBeTruthy();
  });

  it('should populate notes signal from notesInput on init', () => {
    fixture.detectChanges();

    expect(component.notes()).toEqual(mockNotes);
    expect(component.editingIndex()).toBe(-1);
  });

  describe('addNote, editNote, and cancelEdit', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should append a draft note, reset the form, and set editingIndex on addNote()', () => {
      component.addNote();

      expect(component.notes().length).toBe(3);
      expect(component.notes()[2]).toEqual({
        message: '',
        groomer: { id: -1, firstName: 'none', lastName: 'other' },
        dog_id: 5,
      });
      expect(component.editingIndex()).toBe(2);
      expect(component.noteForm.get('message')?.value).toBe('');
      expect(component.noteForm.invalid).toBe(true);
    });

    it('should set editingIndex and populate the form on editNote()', () => {
      component.editNote(1);

      expect(component.editingIndex()).toBe(1);
      expect(component.noteForm.get('message')?.value).toBe('Prefers warm water');
      expect(component.noteForm.valid).toBe(true);
    });

    it('should remove the draft note and reset editingIndex when cancelEdit() is called without an id', () => {
      component.addNote();
      expect(component.notes().length).toBe(3);

      component.cancelEdit();

      expect(component.notes().length).toBe(2);
      expect(component.editingIndex()).toBe(-1);
    });

    it('should preserve existing notes and reset editingIndex when cancelEdit() is called with an id', () => {
      component.editNote(0);

      component.cancelEdit(101);

      expect(component.notes().length).toBe(2);
      expect(component.editingIndex()).toBe(-1);
    });
  });

  describe('saveNote', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should not call noteService when form is invalid', () => {
      component.addNote();
      component.noteForm.get('message')?.setValue('');

      component.saveNote();

      expect(mockNoteService.addNote).not.toHaveBeenCalled();
      expect(mockNoteService.updateNote).not.toHaveBeenCalled();
    });

    it('should add a new note, update notes signal, reset editingIndex, and emit noteAdded', () => {
      const createdNote: Note = {
        id: 103,
        message: 'Needs muzzle for nails',
        dog_id: 5,
        groomer: { id: 42, firstName: 'Alex', lastName: 'Ray' },
      };
      mockNoteService.addNote.mockReturnValue(of(createdNote));

      const noteAddedSpy = vi.fn();
      component.noteAdded.subscribe(noteAddedSpy);

      component.addNote();
      component.noteForm.get('message')?.setValue('Needs muzzle for nails');
      component.saveNote();

      expect(mockNoteService.addNote).toHaveBeenCalledWith(5, {
        message: 'Needs muzzle for nails',
        groomer_id: 42,
      });
      expect(component.notes()[2]).toEqual(createdNote);
      expect(component.editingIndex()).toBe(-1);
      expect(noteAddedSpy).toHaveBeenCalledWith(createdNote);
    });

    it('should update an existing note, replace it in notes signal, and emit noteAdded', () => {
      const updatedNote: Note = {
        ...mockNotes[0],
        message: 'Updated paw note',
      };
      mockNoteService.updateNote.mockReturnValue(of(updatedNote));

      const noteAddedSpy = vi.fn();
      component.noteAdded.subscribe(noteAddedSpy);

      component.editNote(0);
      component.noteForm.get('message')?.setValue('Updated paw note');
      component.saveNote(101);

      expect(mockNoteService.updateNote).toHaveBeenCalledWith(5, {
        id: 101,
        message: 'Updated paw note',
        groomer_id: 42,
      });
      expect(component.notes()[0]).toEqual(updatedNote);
      expect(component.editingIndex()).toBe(-1);
      expect(noteAddedSpy).toHaveBeenCalledWith(updatedNote);
    });

    it('should keep editingIndex active if saveNote fails', () => {
      mockNoteService.addNote.mockReturnValue(
        throwError(() => new Error('Save failed'))
      );

      component.addNote();
      component.noteForm.get('message')?.setValue('Valid message');
      component.saveNote();

      expect(component.editingIndex()).toBe(2);
    });
  });

  describe('deleteNote', () => {
    beforeEach(() => {
      fixture.detectChanges();
    });

    it('should call deleteService and remove the matching note from notes signal', () => {
      mockNoteService.deleteService.mockReturnValue(of(void 0));

      component.deleteNote(101);

      expect(mockNoteService.deleteService).toHaveBeenCalledWith(5, 101);
      expect(component.notes().length).toBe(1);
      expect(component.notes()[0].id).toBe(102);
    });
  });

  describe('date and time formatting helpers', () => {
    it('should format a given date string into short date and short time', () => {
      const isoString = '2026-05-15T14:30:00';
      const expectedParts = new Date(isoString).toLocaleString().split(',');

      expect(component.getShortDate(isoString)).toBe(expectedParts[0]);
      expect(component.getShortTime(isoString)).toBe(expectedParts[1]);
    });

    it('should default to current date/time when no dateString is provided', () => {
      expect(component.getShortDate()).toBeTruthy();
      expect(component.getShortTime()).toBeTruthy();
    });
  });
});