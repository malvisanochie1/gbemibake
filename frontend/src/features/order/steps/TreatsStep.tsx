'use client';

import { Check } from 'lucide-react';
import Image from 'next/image';
import type { Dispatch } from 'react';

import { TextAreaField } from '@/components/ui/FormField';
import { PARFAITS } from '@/content/products';
import { QuantityStepper } from '@/features/order/components/QuantityStepper';
import type { DraftAction, OrderDraft } from '@/features/order/order-draft';
import type { Catalog } from '@/lib/api/orders.api';
import { cn, formatKobo } from '@/lib/utils/format';

interface TreatsStepProps {
  catalog: Catalog;
  draft: OrderDraft;
  dispatch: Dispatch<DraftAction>;
}

export function TreatsStep({ catalog, draft, dispatch }: TreatsStepProps) {
  return (
    <div className="space-y-10">
      <section>
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-berry-950 sm:text-3xl">
          Fruit &amp; Cake Parfait
        </h2>
        <p className="mt-1 text-berry-900/65">Indulge in layers of goodness!</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {catalog.products.map((product) => {
            const photo = PARFAITS.find((parfait) => parfait.slug === product.slug);
            const quantity = draft.quantities[product.slug] ?? 0;
            return (
              <article
                key={product.slug}
                className={cn(
                  'flex items-center gap-4 rounded-[1.75rem] border bg-white p-4 transition-all duration-500',
                  quantity > 0
                    ? 'border-berry-500 shadow-[0_25px_50px_-30px_rgb(229_9_20/0.6)]'
                    : 'border-berry-500/10',
                )}
              >
                <div className="relative h-28 w-20 shrink-0">
                  {photo ? (
                    <Image
                      src={photo.image}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-contain drop-shadow-[0_12px_14px_rgb(0_0_0/0.25)]"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-xl font-bold text-berry-950">{product.name}</h3>
                  <p className="mt-0.5 font-display text-lg font-bold text-berry-500">
                    {formatKobo(product.unitPriceKobo)}
                  </p>
                  <div className="mt-3">
                    <QuantityStepper
                      label={product.name}
                      quantity={quantity}
                      onChange={(next) =>
                        dispatch({ type: 'setQuantity', slug: product.slug, quantity: next })
                      }
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        {catalog.promo.isActive ? (
          <p className="mt-4 inline-flex rounded-full bg-gold-100 px-4 py-2 text-sm font-semibold text-berry-900">
            {catalog.promo.title}: {catalog.promo.discountPercent}% off parfaits, worked out for you
            at the end.
          </p>
        ) : null}
      </section>

      <section>
        <h2 className="font-display text-2xl font-extrabold tracking-tight text-berry-950 sm:text-3xl">
          Cakes, pies, doughnuts, snacks &amp; more
        </h2>
        <p className="mt-1 text-berry-900/65">
          Tell us what you&apos;d like and Gbemi will confirm the price with you.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {catalog.requestCategories.map((category) => {
            const isSelected = draft.otherTreatCategories.includes(category.slug);
            return (
              <button
                key={category.slug}
                type="button"
                onClick={() => dispatch({ type: 'toggleCategory', slug: category.slug })}
                aria-pressed={isSelected}
                className={cn(
                  'inline-flex items-center gap-2 rounded-full border px-5 py-3 text-sm font-bold transition-all duration-300 active:scale-95',
                  isSelected
                    ? 'border-berry-500 bg-berry-500 text-cream-50'
                    : 'border-berry-500/15 bg-white text-berry-900 hover:border-berry-500/40',
                )}
              >
                {isSelected ? <Check className="size-4" strokeWidth={3} /> : null}
                {category.name}
              </button>
            );
          })}
        </div>
        {draft.otherTreatCategories.length > 0 ? (
          <TextAreaField
            className="mt-5"
            label="What would you like?"
            hint="Type, flavour, size, how many, and any writing on the cake."
            rows={4}
            maxLength={600}
            value={draft.otherTreats}
            onChange={(event) =>
              dispatch({ type: 'update', patch: { otherTreats: event.target.value } })
            }
            placeholder="e.g. A 2-layer chocolate birthday cake that says “Happy 30th Tolu”, plus 20 meat pies"
          />
        ) : null}
      </section>
    </div>
  );
}
