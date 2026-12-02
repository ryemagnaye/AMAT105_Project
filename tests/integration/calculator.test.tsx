import React from "react";
import { describe, expect, it } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CalculatorWorkspace } from "@/features/calculator/components/calculator-workspace";

describe("CalculatorWorkspace Integration", () => {
  it("calculates the default CMSC 150 example and renders L, U, determinant, and verification", async () => {
    render(<CalculatorWorkspace />);

    expect(screen.getByText("Your solution starts here.")).toBeInTheDocument();

    const calcBtn = screen.getByRole("button", { name: /Calculate LU Decomposition/i });
    fireEvent.click(calcBtn);

    await waitFor(() => {
      expect(screen.getByText(/Decomposition Results \(A = LU\)/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Decomposition verified/i)).toBeInTheDocument();
    expect(screen.getAllByText("210.353").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Step-by-Step Mathematical Solution/i)).toBeInTheDocument();
  });

  it("handles zero pivot and allows retrying with partial pivoting", async () => {
    render(<CalculatorWorkspace />);

    const select = screen.getByLabelText(/Load matrix example/i);
    fireEvent.change(select, { target: { value: "pivoting-required-2x2" } });

    const calcBtn = screen.getByRole("button", { name: /Calculate LU Decomposition/i });
    fireEvent.click(calcBtn);

    await waitFor(() => {
      expect(screen.getByText("A zero pivot was encountered")).toBeInTheDocument();
    });

    const retryBtn = screen.getByRole("button", { name: /Retry with Partial Pivoting/i });
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getByText(/Decomposition Results \(PA = LU\)/i)).toBeInTheDocument();
    });

    expect(screen.getAllByText("-2").length).toBeGreaterThanOrEqual(1);
  });
});
