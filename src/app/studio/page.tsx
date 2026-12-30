"use client";
import dynamic from "next/dynamic";
import { stageMotion } from "@/features/factory/core/clock";
import { useEffect } from "react";
import { useFactoryStore } from "@/store/factory-store";
const C = dynamic(() => import("@/features/factory/components/factory-canvas"), { ssr: false });
const noop = () => {};
export default function P() {
  useEffect(() => { (window as unknown as {store:unknown}).store = useFactoryStore; Object.assign(window,{stageMotion}); }, []);
  return <div style={{ position: "fixed", inset: 0 }}><C quality="high" reducedMotion visible onReady={noop} onLost={noop} /></div>;
}
