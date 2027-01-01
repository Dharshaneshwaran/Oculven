import {invoke} from '@tauri-apps/api/core'
import type {Transport} from './transport'

// True only inside the desktop shell, where Rust owns the serial port.
export const native = '__TAURI_INTERNALS__' in window

export const ports = () => invoke<string[]>('ports')

export const tauriTransport = (name: string): Transport => ({
 open: () => invoke('open', {name}),
 exchange: lines => invoke<string>('exchange', {lines}),
 close: () => invoke('close')
})
