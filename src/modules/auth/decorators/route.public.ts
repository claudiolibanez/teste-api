import { SetMetadata } from '@nestjs/common'

export const IS_ROUTE_PUBLIC_KEY = 'isRoutePublic'
export const Public = () => SetMetadata(IS_ROUTE_PUBLIC_KEY, true)
export const RoutePublic = Public
