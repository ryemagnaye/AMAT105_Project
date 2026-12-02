/// <reference lib="webworker" />

import { decomposeWithoutPivoting } from "@/lib/math/lu-decomposition";
import { decomposePartialPivoting } from "@/lib/math/lu-pivoting";
import { verifyLUDecomposition } from "@/lib/math/verification";
import type { WorkerRequest, WorkerResponse } from "@/types/worker.types";

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (msg.type !== "DECOMPOSE") return;

  const { requestId, method, n, data, recordHistory, recordCheckpoints, runVerification } = msg;

  try {
    const options = {
      recordHistory,
      recordCheckpoints,
      onProgress: (p: { stage: number; totalStages: number; percent: number }) => {
        const progressMsg: WorkerResponse = {
          type: "PROGRESS",
          requestId,
          phase: "decompose",
          percent: p.percent,
          stage: p.stage,
          totalStages: p.totalStages,
        };
        self.postMessage(progressMsg);
      },
    };

    const result =
      method === "partial_pivoting"
        ? decomposePartialPivoting(data, n, options)
        : decomposeWithoutPivoting(data, n, options);

    let verification = null;
    if (runVerification && result.status === "success") {
      verification = verifyLUDecomposition(result.A, result.L, result.U, result.perm, n, {
        onProgress: (percent) => {
          const progressMsg: WorkerResponse = {
            type: "PROGRESS",
            requestId,
            phase: "verify",
            percent,
          };
          self.postMessage(progressMsg);
        },
      });
    }

    const response: WorkerResponse = {
      type: "RESULT",
      requestId,
      result,
      verification,
    };
    self.postMessage(response);
  } catch (err) {
    const response: WorkerResponse = {
      type: "ERROR",
      requestId,
      message: err instanceof Error ? err.message : "Worker computation failed.",
    };
    self.postMessage(response);
  }
};
