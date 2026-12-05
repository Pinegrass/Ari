import React from 'react';
import {Linking} from 'react-native';
import {fireEvent,render,waitFor} from '@testing-library/react-native';
import LegacyUpgradeNotice from '../LegacyUpgradeNotice';
import {LEGACY_PLAY_URL} from '../../lib/legacyUpgrade';
it('never navigates automatically or promises the new store version is available',async()=>{
 const open=jest.spyOn(Linking,'openURL').mockResolvedValue(undefined);const screen=render(<LegacyUpgradeNotice feature="goals"/>);
 expect(open).not.toHaveBeenCalled();expect(screen.getByText(/Check Google Play for availability/)).toBeTruthy();
 expect(screen.getByText(/Keep Ari installed/)).toBeTruthy();fireEvent.press(screen.getByText('Check Google Play'));await waitFor(()=>expect(open).toHaveBeenCalledWith(LEGACY_PLAY_URL));open.mockRestore();
});
