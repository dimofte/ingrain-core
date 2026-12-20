import { useFeedbackSheetStore } from '../useFeedbackSheetStore';

const reset = () => useFeedbackSheetStore.setState({ isOpen: false, screenContext: null });

describe('useFeedbackSheetStore', () => {
  beforeEach(reset);

  it('starts closed with no screen context', () => {
    const s = useFeedbackSheetStore.getState();
    expect(s.isOpen).toBe(false);
    expect(s.screenContext).toBeNull();
  });

  it('open() and close() toggle isOpen', () => {
    useFeedbackSheetStore.getState().open();
    expect(useFeedbackSheetStore.getState().isOpen).toBe(true);
    useFeedbackSheetStore.getState().close();
    expect(useFeedbackSheetStore.getState().isOpen).toBe(false);
  });

  it('setScreenContext() stores the current screen identity', () => {
    const ctx = { screenId: 's1', lessonId: 'l1', screenOrder: 3 };
    useFeedbackSheetStore.getState().setScreenContext(ctx);
    expect(useFeedbackSheetStore.getState().screenContext).toEqual(ctx);
    useFeedbackSheetStore.getState().setScreenContext(null);
    expect(useFeedbackSheetStore.getState().screenContext).toBeNull();
  });
});
