'use client';

import { useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  hydrateSocialUiState,
  selectSocialUi,
} from '@/store/slices/socialUiSlice';
import {
  loadSocialUiState,
  saveSocialUiState,
} from '@/lib/social-media/socialUiStorage';

export function SocialUiInitializer() {
  const dispatch = useAppDispatch();
  const socialUi = useAppSelector(selectSocialUi);

  useEffect(() => {
    const persisted = loadSocialUiState();
    dispatch(hydrateSocialUiState(persisted ?? {}));
  }, [dispatch]);

  useEffect(() => {
    if (!socialUi.isHydrated) {
      return;
    }
    saveSocialUiState(socialUi);
  }, [socialUi]);

  return null;
}
