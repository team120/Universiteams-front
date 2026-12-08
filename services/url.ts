import { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { ReadonlyURLSearchParams } from 'next/navigation'

export const Url = {
  setUrlParam: (
    router: AppRouterInstance,
    pathname: string,
    searchQuery: ReadonlyURLSearchParams,
    paramName: string,
    value: string | null,
    // Parameters that depend on this one, removed in the same navigation
    alsoRemove: string[] = []
  ): ReadonlyURLSearchParams => {
    const currentUrlParams = new URLSearchParams(searchQuery.toString())
    alsoRemove.forEach((name) => currentUrlParams.delete(name))

    if (value === null || value === undefined || value === '') {
      currentUrlParams.delete(paramName)
    } else {
      currentUrlParams.set(paramName, value)
    }

    router.push(`${pathname}?${currentUrlParams.toString()}`)

    return currentUrlParams as ReadonlyURLSearchParams
  },

  removeUrlParam: (
    router: AppRouterInstance,
    pathname: string,
    searchQuery: ReadonlyURLSearchParams,
    paramName: string
  ): ReadonlyURLSearchParams => {
    const currentUrlParams = new URLSearchParams(searchQuery.toString())
    currentUrlParams.delete(paramName)

    router.push(`${pathname}?${currentUrlParams.toString()}`)

    return currentUrlParams as ReadonlyURLSearchParams
  },

  removeUrlParams: (
    router: AppRouterInstance,
    pathname: string,
    searchQuery: ReadonlyURLSearchParams,
    paramNames: string[]
  ) => {
    const currentUrlParams = new URLSearchParams(searchQuery.toString())
    paramNames.forEach((paramName) => currentUrlParams.delete(paramName))

    router.push(`${pathname}?${currentUrlParams.toString()}`)
  },

  appendToUrl: (
    router: AppRouterInstance,
    pathname: string,
    searchQuery: ReadonlyURLSearchParams,
    paramName: string,
    values: string[]
  ) => {
    const currentUrlParams = new URLSearchParams(searchQuery.toString())

    values.forEach((value) => {
      if (currentUrlParams.getAll(paramName).find((v) => v === value) === undefined) {
        currentUrlParams.append(paramName, value)
      }
    })

    router.push(`${pathname}?${currentUrlParams.toString()}`)
  },

  replaceArrayInUrl: (
    router: AppRouterInstance,
    pathname: string,
    searchQuery: ReadonlyURLSearchParams,
    paramName: string,
    values: string[]
  ) => {
    const currentUrlParams = new URLSearchParams(searchQuery.toString())

    currentUrlParams.delete(paramName)
    values.forEach((value) => {
      if (currentUrlParams.getAll(paramName).find((v) => v === value) === undefined) {
        currentUrlParams.append(paramName, value)
      }
    })

    router.push(`${pathname}?${currentUrlParams.toString()}`)
  },
}
