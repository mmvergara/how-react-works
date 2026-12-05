"use client"

import { useSyncExternalStore } from "react"

export type Toast = { id: number; title: string; description?: string }

const DURATION_MS = 2800

let toasts: Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()

function emit() {
  listeners.forEach((listener) => listener())
}

export function showToast(title: string, description?: string) {
  const toast = { id: nextId++, title, description }
  toasts = [...toasts.slice(-2), toast]
  emit()
  window.setTimeout(() => {
    toasts = toasts.filter((item) => item.id !== toast.id)
    emit()
  }, DURATION_MS)
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const NONE: Toast[] = []

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    subscribe,
    () => toasts,
    () => NONE
  )
}
