import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { id } = await params

  const trip = await prisma.trip.findFirst({ where: { id, userId: session.user.id } })
  if (!trip) return NextResponse.json({ error: 'Viagem não encontrada' }, { status: 404 })

  await prisma.trip.delete({ where: { id } })
  return NextResponse.json({ success: true })
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 })

  const { id } = await params
  const body = await req.json()
  const {
    date, initialKm, finalKm, earnings,
    fuelLiters, pricePerLiter, additionalCosts, notes
  } = body

  const kmDriven = parseFloat(finalKm) - parseFloat(initialKm)
  const fuelCost = parseFloat(fuelLiters) * parseFloat(pricePerLiter)
  const netProfit = parseFloat(earnings) - fuelCost - parseFloat(additionalCosts || 0)
  const profitPerKm = kmDriven > 0 ? netProfit / kmDriven : 0

  const trip = await prisma.trip.update({
    where: { id },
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
    },
  })

  return NextResponse.json(trip)
}
