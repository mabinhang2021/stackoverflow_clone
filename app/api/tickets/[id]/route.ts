import tickets from "@/app/database";
import { NextResponse } from "next/server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const ticket = tickets.find((ticket) => ticket.id === parseInt(id));
  return NextResponse.json(ticket);
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { name, description, status, type } = await request.json();
  const ticket = tickets.find((ticket) => ticket.id === parseInt(id));
  if (!ticket) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  if (ticket) {
    ticket.name = name;
    ticket.description = description;
    ticket.status = status;
    ticket.type = type;
  }
  return NextResponse.json(ticket);
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const index = tickets.findIndex((ticket) => ticket.id === parseInt(id));
  if (index === -1) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }
  tickets.splice(index, 1);
  return NextResponse.json({ message: "Ticket deleted successfully" });
}
