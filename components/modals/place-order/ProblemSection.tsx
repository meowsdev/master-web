'use client';

import { Alert02Icon, Note01Icon, ScaleIcon, Wrench01Icon } from '@hugeicons/core-free-icons';
import { useLocalizedName, useT } from '@/lib/i18n';
import { OrderAnswer } from '@/types/order-placement.types';
import { usePlaceOrderForm } from '@/hooks/usePlaceOrderForm';
import { CountStepper } from './CountStepper';
import { OrderField, OrderSelect, fieldControlClass } from './OrderField';
import { formatTaka } from './format-taka';
import { FormPart } from './FormPart';

type FormState = ReturnType<typeof usePlaceOrderForm>;

/*
 * Main service -> sub-service ("problem", with a quantity when countable)
 * -> optional text -> the main service's follow-up questions.
 */
export function ProblemSection({ state }: { state: FormState }) {
  const t = useT();
  const l = useLocalizedName();
  const { catalog, category, subService } = state;

  return (
    <FormPart step={1} title={t('Service details')} hint={t('Which service, what problem')} isDone={Boolean(subService)}>
      <OrderSelect
        icon={Wrench01Icon}
        placeholder={t('Select a service')}
        value={state.categoryId}
        options={(catalog?.categories ?? []).map((item) => ({ value: item.id, label: l(item.name, item.nameBn) }))}
        onChange={state.selectCategory}
      />

      {category && (
        <div className="flex items-end gap-[16px]">
          <div className="min-w-0 flex-1">
            <OrderSelect
              icon={Alert02Icon}
              placeholder={t('Select the problem')}
              value={state.subServiceId}
              options={category.services.map((service) => ({
                value: service.id,
                label: `${l(service.name, service.nameBn)} (${formatTaka(service.basePrice)})`,
              }))}
              onChange={state.selectSubService}
            />
          </div>
          {subService?.isCountable && (
            <CountStepper
              label={t('How many units')}
              value={state.quantity}
              max={subService.maxQuantity}
              onChange={state.setQuantity}
            />
          )}
        </div>
      )}

      {subService && (
        <OrderField icon={Note01Icon}>
          <input
            value={state.description}
            onChange={(event) => state.setDescription(event.target.value)}
            maxLength={1000}
            placeholder={t('You can describe the problem if you like...')}
            className={fieldControlClass}
          />
        </OrderField>
      )}

      {subService &&
        category?.questions.map((question) => {
          const answer = state.answers[question.id];
          const chosen = question.options.find((option) => option.id === answer?.optionId);
          return (
            <div key={question.id} className="flex items-end gap-[16px]">
              <div className="min-w-0 flex-1">
                <OrderSelect
                  icon={ScaleIcon}
                  placeholder={question.text}
                  value={answer?.optionId ?? null}
                  options={question.options.map((option) => ({
                    value: option.id,
                    label: `${option.label}${Number(option.unitPrice) > 0 ? ` (${formatTaka(option.unitPrice)})` : ''}`,
                  }))}
                  onChange={(optionId) =>
                    state.setAnswer(optionId ? ({ questionId: question.id, optionId, count: 1 } as OrderAnswer) : null, question.id)
                  }
                />
              </div>
              {chosen?.isCountable && answer && (
                <CountStepper
                  label={`${t('How many units')}: ${question.text}`}
                  value={answer.count}
                  // A risky outdoor unit can't outnumber the ACs being serviced.
                  max={state.quantity}
                  onChange={(count) => state.setAnswer({ ...answer, count }, question.id)}
                />
              )}
            </div>
          );
        })}
    </FormPart>
  );
}
