// A byte pipe to the Uno. exchange writes the lines, then returns whatever text arrived since the last call.
export interface Transport {
 open(): Promise<void>
 exchange(lines: string[]): Promise<string>
 close(): Promise<void>
}
