"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { decomposeWithoutPivoting } from "@/lib/math/lu-decomposition";
import { decomposePartialPivoting } from "@/lib/math/lu-pivoting";
import type { DecompositionMethod, LUDecompositionResult } from "@/lib/math/lu-types";
import { verifyLUDecomposition, type VerificationResult } from "@/lib/math/verification";
import type { WorkerRequest, WorkerResponse } from "@/types/worker.types";

export interface ComputationProgress {
  phase: "decompose" | "verify";
  percent: number;
  stage?: number;
  totalStages?: number;
}

export function useComputationWorker() {
  const workerRef = useRef<Worker | null>(null);
  const activeRequestIdRef = useRef<string | null>(null);
  const [isComputing, setIsComputing] = useState(false);
  const [progress, setProgress] = useState<ComputationProgress | null>(null);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => terminateWorker();
  }, [terminateWorker]);

  const cancel = useCallback(() => {
    activeRequestIdRef.current = null;
    terminateWorker();
    setIsComputing(false);
    setProgress(null);
  }, [terminateWorker]);

  const runComputation = useCallback(
    (params: {
      method: DecompositionMethod;
      n: number;
      data: Float64Array;
      recordHistory?: boolean;
      recordCheckpoints?: boolean;
      runVerification?: boolean;
    }): Promise<{
      result: LUDecompositionResult;
      verification: VerificationResult | null;
      cancelled: boolean;
    }> => {
      const {
        method,
        n,
        data,
        recordHistory = true,
        recordCheckpoints = n <= 400,
        runVerification = true,
      } = params;

      const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      activeRequestIdRef.current = requestId;
      setIsComputing(true);
      setProgress({ phase: "decompose", percent: 0, stage: 0, totalStages: Math.max(0, n - 1) });

      // For very small matrices or environments without Worker (e.g. unit tests), run directly
      if (typeof Worker === "undefined" || n <= 10) {
        return new Promise((resolve) => {
          const result =
            method === "partial_pivoting"
              ? decomposePartialPivoting(data, n, { recordHistory, recordCheckpoints })
              : decomposeWithoutPivoting(data, n, { recordHistory, recordCheckpoints });
          const verification =
            runVerification && result.status === "success"
              ? verifyLUDecomposition(result.A, result.L, result.U, result.perm, n)
              : null;
          setIsComputing(false);
          setProgress(null);
          resolve({ result, verification, cancelled: false });
        });
      }

      return new Promise((resolve, reject) => {
        try {
          if (!workerRef.current) {
            workerRef.current = new Worker(
              new URL("../../../workers/computation.worker.ts", import.meta.url)
            );
          }
          const worker = workerRef.current;

          const handleMessage = (event: MessageEvent<WorkerResponse>) => {
            const msg = event.data;
            if (msg.requestId !== requestId) return;

            if (msg.type === "PROGRESS") {
              setProgress({
                phase: msg.phase,
                percent: msg.percent,
                stage: msg.stage,
                totalStages: msg.totalStages,
              });
            } else if (msg.type === "RESULT") {
              worker.removeEventListener("message", handleMessage);
              worker.removeEventListener("error", handleError);
              setIsComputing(false);
              setProgress(null);
              resolve({ result: msg.result, verification: msg.verification, cancelled: false });
            } else if (msg.type === "ERROR") {
              worker.removeEventListener("message", handleMessage);
              worker.removeEventListener("error", handleError);
              setIsComputing(false);
              setProgress(null);
              reject(new Error(msg.message));
            }
          };

          const handleError = (err: ErrorEvent) => {
            worker.removeEventListener("message", handleMessage);
            worker.removeEventListener("error", handleError);
            setIsComputing(false);
            setProgress(null);
            reject(new Error(err.message || "Web Worker error"));
          };

          worker.addEventListener("message", handleMessage);
          worker.addEventListener("error", handleError);

          const request: WorkerRequest = {
            type: "DECOMPOSE",
            requestId,
            method,
            n,
            data: new Float64Array(data),
            recordHistory,
            recordCheckpoints,
            runVerification,
          };
          worker.postMessage(request);
        } catch {
          // Fallback to main thread if worker instantiation fails
          const result =
            method === "partial_pivoting"
              ? decomposePartialPivoting(data, n, { recordHistory, recordCheckpoints })
              : decomposeWithoutPivoting(data, n, { recordHistory, recordCheckpoints });
          const verification =
            runVerification && result.status === "success"
              ? verifyLUDecomposition(result.A, result.L, result.U, result.perm, n)
              : null;
          setIsComputing(false);
          setProgress(null);
          resolve({ result, verification, cancelled: false });
        }
      });
    },
    []
  );

  return {
    isComputing,
    progress,
    runComputation,
    cancel,
  };
}
