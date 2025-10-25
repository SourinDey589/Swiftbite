
import { EventEmitter } from 'events';

// This is a simple event emitter that will be used to globally handle permission errors.
// It's a client-side only utility.
export const errorEmitter = new EventEmitter();
