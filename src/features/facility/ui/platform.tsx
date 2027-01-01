"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { goTo, useFacility } from "../store";
import type { Facility } from "../types";

const Viewport = dynamic(() => import("../scene/viewport"), { ssr: false });

export function Platform({ facility }: { facility: Facility }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    useFacility.setState({ facility });
    const q = new URLSearchParams(location.search);
    goTo(q.get("view") ?? facility.home);
    setOn(true);
  }, [facility]);
  return <div className="fixed inset-0">{on && <Viewport small={false} />}</div>;
}
