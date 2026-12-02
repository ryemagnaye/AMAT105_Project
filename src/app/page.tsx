import React from "react";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CalculatorWorkspace } from "@/features/calculator/components/calculator-workspace";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <CalculatorWorkspace />
      </main>
      <Footer />
    </div>
  );
}
