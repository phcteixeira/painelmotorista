import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const month = searchParams.get('month')
  const year = searchParams.get('year')

  let where: Record<string, unknown> = { userId: session.user.id }

  if (month && year) {
    const startDate = new Date(parseInt(year), parseInt(month) - 1, 1)
    const endDate = new Date(parseInt(year), parseInt(month), 0, 23, 59, 59)
    where.date = { gte: startDate, lte: endDate }
  }

  const trips = await prisma.trip.findMany({
    where,
    orderBy: { date: 'desc' },
  })

  return NextResponse.json(trips)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  try {
    const body = await req.json()
    const {
      date, initialKm, finalKm, earnings,
      fuelLiters, pricePerLiter, additionalCosts, notes
    } = body

    const kmDriven = parseFloat(finalKm) - parseFloat(initialKm)
    const fuelCost = parseFloat(fuelLiters) * parseFloat(pricePerLiter)
    const netProfit = parseFloat(earnings) - fuelCost - parseFloat(additionalCosts || 0)
    const profitPerKm = kmDriven > 0 ? netProfit / kmDriven : 0

    const trip = await prisma.trip.create({
      data: {
        date: new Date(date),
        initialKm: parseFloat(initialKm),
        finalKm: parseFloat(finalKm),
        kmDriven,
        earnings: parseFloat(earnings),
        fuelLiters: parseFloat(fuelLiters),
        pricePerLiter: parseFloat(pricePerLiter),
        fuelCost,
        additionalCosts: parseFloat(additionalCosts || 0),
        netProfit,
        profitPerKm,
        notes,
        userId: session.user.id,
      },
    })

    return NextResponse.json(trip, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Erro ao salvar viagem' }, { status: 500 })
  }
}
