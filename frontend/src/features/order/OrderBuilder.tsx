'use client';

import { ArrowLeft, ArrowRight, LoaderCircle, RotateCcw } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { OrderConfirmation } from '@/features/order/components/OrderConfirmation';
import { OrderSummaryCard } from '@/features/order/components/OrderSummaryCard';
import { StepIndicator } from '@/features/order/components/StepIndicator';
import {
  previewPrice,
  STEPS,
  stepProblem,
  toOrderRequest,
  type OrderDraft,
  type StepId,
} from '@/features/order/order-draft';
import { DateStep } from '@/features/order/steps/DateStep';
import { DetailsStep } from '@/features/order/steps/DetailsStep';
import { PaymentStep } from '@/features/order/steps/PaymentStep';
import { ReviewStep } from '@/features/order/steps/ReviewStep';
import { TreatsStep } from '@/features/order/steps/TreatsStep';
import { useSavedDraft } from '@/features/order/use-saved-draft';
import { createAssistantToolHandler } from '@/features/order/voice-call/assistant-tools';
import { VoiceCallPanel } from '@/features/order/voice-call/VoiceCallPanel';
import { ApiError } from '@/lib/api/http';
import {
  fetchCatalog,
  fetchReferrer,
  submitOrder,
  type Catalog,
  type PlacedOrder,
} from '@/lib/api/orders.api';
import { formatKobo } from '@/lib/utils/format';

const STEP_FOR_ERROR: Record<string, StepId> = {
  date_full: 'date',
  date_closed: 'date',
  date_out_of_range: 'date',
  invalid_phone: 'details',
  invalid_referral: 'details',
  invalid_voice_note: 'details',
};

export function OrderBuilder() {
  const searchParams = useSearchParams();
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loadError, setLoadError] = useState('');
  const [step, setStep] = useState<StepId>('treats');
  const [problem, setProblem] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  const [placedPaid, setPlacedPaid] = useState(false);
  const [placedName, setPlacedName] = useState('');
  const [referrer, setReferrer] = useState<{ code: string; firstName: string } | null>(null);
  const [humanCheckToken, setHumanCheckToken] = useState('');
  const { draft, dispatch, clearSavedDraft } = useSavedDraft();
  const idempotencyKeyRef = useRef<string>('');
  const draftRef = useRef<OrderDraft>(draft);
  const topRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  const loadCatalog = useCallback(async () => {
    setLoadError('');
    try {
      setCatalog(await fetchCatalog());
    } catch (error) {
      setLoadError(error instanceof ApiError ? error.message : 'We could not load the menu.');
    }
  }, []);

  useEffect(() => {
    fetchCatalog()
      .then(setCatalog)
      .catch((error: unknown) =>
        setLoadError(error instanceof ApiError ? error.message : 'We could not load the menu.'),
      );
  }, []);

  // Links like /order?ref=CODE&treat=cakes pre-fill the form.
  useEffect(() => {
    const referralCode = searchParams
      .get('ref')
      ?.toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 12);
    if (referralCode) dispatch({ type: 'update', patch: { referralCode } });
  }, [searchParams, dispatch]);

  useEffect(() => {
    if (!catalog) return;
    const treat = searchParams.get('treat');
    if (!treat) return;
    if (
      catalog.products.some((product) => product.slug === treat) &&
      !draftRef.current.quantities[treat]
    ) {
      dispatch({ type: 'setQuantity', slug: treat, quantity: 1 });
    }
    if (
      catalog.requestCategories.some((category) => category.slug === treat) &&
      !draftRef.current.otherTreatCategories.includes(treat)
    ) {
      dispatch({ type: 'toggleCategory', slug: treat });
    }
  }, [catalog, searchParams, dispatch]);

  useEffect(() => {
    const code = draft.referralCode;
    if (code.length < 4) return;
    const timer = window.setTimeout(() => {
      fetchReferrer(code)
        .then((found) => setReferrer({ code, firstName: found.firstName }))
        .catch(() => setReferrer(null));
    }, 400);
    return () => window.clearTimeout(timer);
  }, [draft.referralCode]);

  const referrerName = referrer && referrer.code === draft.referralCode ? referrer.firstName : '';

  const preview = useMemo(() => (catalog ? previewPrice(draft, catalog) : null), [catalog, draft]);
  const completedSteps = useMemo(
    () =>
      catalog
        ? STEPS.filter((item) => !stepProblem(item.id, draft, catalog)).map((item) => item.id)
        : [],
    [catalog, draft],
  );

  const goTo = (next: StepId) => {
    setProblem('');
    setStep(next);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const stepIndex = STEPS.findIndex((item) => item.id === step);

  const goNext = () => {
    if (!catalog) return;
    const issue = stepProblem(step, draft, catalog);
    if (issue) {
      setProblem(issue);
      return;
    }
    const next = STEPS[stepIndex + 1];
    if (next) goTo(next.id);
  };

  const placeOrder = useCallback(
    async (
      paymentSent = false,
    ): Promise<{
      ok: boolean;
      orderNumber?: string;
      error?: string;
    }> => {
      if (!catalog) return { ok: false, error: 'Menu not loaded' };
      const current = draftRef.current;
      for (const item of STEPS) {
        const issue = stepProblem(item.id, current, catalog);
        if (issue) {
          setStep(item.id);
          setProblem(issue);
          return { ok: false, error: issue };
        }
      }

      if (!idempotencyKeyRef.current) idempotencyKeyRef.current = crypto.randomUUID();
      setIsSubmitting(true);
      setProblem('');
      try {
        const order = await submitOrder(
          toOrderRequest(
            current,
            idempotencyKeyRef.current,
            humanCheckToken || undefined,
            paymentSent,
          ),
        );
        idempotencyKeyRef.current = '';
        clearSavedDraft();
        setPlacedName(current.name.trim().split(' ')[0] ?? '');
        setPlacedOrder(order);
        setPlacedPaid(paymentSent);
        dispatch({ type: 'reset' });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return { ok: true, orderNumber: order.orderNumber };
      } catch (error) {
        const apiError = error instanceof ApiError ? error : null;
        const message = apiError?.message ?? 'Something went wrong. Please try again.';
        // A rejected order will never succeed with the same key, so start fresh next time.
        if (apiError && apiError.status >= 400 && apiError.status < 500)
          idempotencyKeyRef.current = '';
        if (apiError?.code === 'invalid_voice_note') {
          dispatch({ type: 'update', patch: { voiceNoteId: '', voiceTranscript: '' } });
        }
        if (apiError?.code?.startsWith('date_')) void loadCatalog();
        const errorStep = apiError ? STEP_FOR_ERROR[apiError.code] : undefined;
        if (errorStep) setStep(errorStep);
        setProblem(message);
        return { ok: false, error: message };
      } finally {
        setIsSubmitting(false);
      }
    },
    [catalog, clearSavedDraft, dispatch, humanCheckToken, loadCatalog],
  );

  // Built at call time so the assistant always works on the latest order.
  const handleAssistantTool = useCallback(
    (name: string, args: Record<string, unknown>) => {
      if (!catalog) return Promise.resolve({ ok: false, error: 'Menu not loaded' });
      return createAssistantToolHandler({
        getDraft: () => draftRef.current,
        catalog,
        dispatch,
        goToPayment: () => goTo('payment'),
      })(name, args);
    },
    [catalog, dispatch],
  );

  if (placedOrder) {
    return (
      <div className="px-[6%] py-16 sm:py-20">
        <OrderConfirmation order={placedOrder} firstName={placedName} isPaid={placedPaid} />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto max-w-md px-[6%] py-24 text-center">
        <p className="text-lg text-berry-950">{loadError}</p>
        <button
          type="button"
          onClick={() => void loadCatalog()}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-berry-500 px-6 py-3 font-bold text-cream-50"
        >
          <RotateCcw className="size-4" /> Try again
        </button>
      </div>
    );
  }

  if (!catalog || !preview) {
    return (
      <div className="grid place-items-center py-32" aria-busy="true">
        <LoaderCircle className="size-8 animate-spin text-berry-500" />
        <span className="sr-only">Loading the menu</span>
      </div>
    );
  }

  if (!catalog.availability.isAcceptingOrders) {
    return (
      <div className="mx-auto max-w-lg px-[6%] py-24 text-center">
        <h2 className="font-display text-3xl font-extrabold text-berry-950">
          Orders are paused for now
        </h2>
        <p className="mt-3 text-berry-900/70">
          Gbemi is fully booked at the moment. Please check back soon.
        </p>
      </div>
    );
  }

  return (
    <div ref={topRef} className="mx-auto max-w-7xl scroll-mt-24 px-[6%] pt-8 pb-36 lg:pb-20">
      {catalog.voiceCall.isEnabled ? (
        <div className="mb-10">
          <VoiceCallPanel
            onTool={handleAssistantTool}
            maxMinutes={Math.round(catalog.voiceCall.maxSeconds / 60)}
          />
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-12">
        <div className="min-w-0">
          <StepIndicator current={step} completed={completedSteps} onSelect={goTo} />

          <div className="mt-10">
            {step === 'treats' ? (
              <TreatsStep catalog={catalog} draft={draft} dispatch={dispatch} />
            ) : null}
            {step === 'date' ? (
              <DateStep catalog={catalog} draft={draft} dispatch={dispatch} />
            ) : null}
            {step === 'details' ? (
              <DetailsStep
                catalog={catalog}
                draft={draft}
                dispatch={dispatch}
                referrerName={referrerName}
              />
            ) : null}
            {step === 'review' ? (
              <ReviewStep catalog={catalog} draft={draft} onHumanCheckToken={setHumanCheckToken} />
            ) : null}
            {step === 'payment' ? (
              <PaymentStep preview={preview} customerName={draft.name} />
            ) : null}
          </div>

          {problem ? (
            <p
              className="mt-6 rounded-2xl bg-berry-50 px-5 py-4 font-semibold text-berry-700"
              role="alert"
            >
              {problem}
            </p>
          ) : null}

          <div className="mt-8 hidden items-center gap-3 lg:flex">
            {stepIndex > 0 ? (
              <button
                type="button"
                onClick={() => goTo(STEPS[stepIndex - 1]?.id ?? 'treats')}
                className="inline-flex items-center gap-2 rounded-full border border-berry-500/20 px-6 py-4 font-bold text-berry-900 transition-transform duration-300 active:scale-95"
              >
                <ArrowLeft className="size-5" /> Back
              </button>
            ) : null}
            <PrimaryAction
              step={step}
              canPayNow={preview.totalKobo > 0}
              isSubmitting={isSubmitting}
              onNext={goNext}
              onPlace={(paymentSent) => void placeOrder(paymentSent)}
            />
          </div>
        </div>

        <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <OrderSummaryCard
            preview={preview}
            catalog={catalog}
            neededOn={draft.neededOn}
            otherTreats={draft.otherTreats}
            otherTreatCategories={draft.otherTreatCategories}
            noteMessage={draft.noteMessage}
            referrerName={referrerName}
          />
        </aside>
      </div>

      {/* Phone action bar: total and the next step always within thumb reach. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-berry-500/10 bg-cream-50/95 px-[5%] pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
        <div className="flex items-center gap-3">
          {stepIndex > 0 ? (
            <button
              type="button"
              onClick={() => goTo(STEPS[stepIndex - 1]?.id ?? 'treats')}
              aria-label="Back"
              className="grid size-13 shrink-0 place-items-center rounded-full border border-berry-500/20 text-berry-900"
            >
              <ArrowLeft className="size-5" />
            </button>
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-berry-900/55">Total</p>
            <p className="font-display text-xl font-extrabold whitespace-nowrap text-berry-950 tabular-nums">
              {formatKobo(preview.totalKobo)}
              {preview.hasOtherTreats ? (
                <span className="text-xs font-semibold text-berry-900/55"> + more</span>
              ) : null}
            </p>
          </div>
          <PrimaryAction
            step={step}
            canPayNow={preview.totalKobo > 0}
            isSubmitting={isSubmitting}
            onNext={goNext}
            onPlace={(paymentSent) => void placeOrder(paymentSent)}
          />
        </div>
      </div>
    </div>
  );
}

interface PrimaryActionProps {
  step: StepId;
  canPayNow: boolean;
  isSubmitting: boolean;
  onNext: () => void;
  onPlace: (paymentSent: boolean) => void;
}

function PrimaryAction({ step, canPayNow, isSubmitting, onNext, onPlace }: PrimaryActionProps) {
  const isPayment = step === 'payment';
  const idleLabel = isPayment
    ? canPayNow
      ? "I've made the transfer"
      : 'Place order'
    : step === 'review'
      ? 'Continue to payment'
      : 'Continue';

  return (
    <button
      type="button"
      onClick={isPayment ? () => onPlace(canPayNow) : onNext}
      disabled={isSubmitting}
      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-berry-500 px-7 py-4 font-bold whitespace-nowrap text-cream-50 shadow-[0_15px_35px_-12px_rgb(229_9_20/0.85)] transition-transform duration-300 active:scale-95 disabled:opacity-70"
    >
      {isSubmitting ? <LoaderCircle className="size-5 animate-spin" /> : null}
      {isSubmitting ? 'Placing order…' : idleLabel}
      {!isPayment && !isSubmitting ? <ArrowRight className="size-5" /> : null}
    </button>
  );
}
