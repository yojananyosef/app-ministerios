import { IconTrendingDown, IconTrendingUp } from "@tabler/icons-react";

import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type SectionCardsProps = {
  totalResponses: number;
  avgGlobal: number;
  activeMinistries: number;
  selectedLabel: string;
};

export function SectionCards({
  totalResponses,
  avgGlobal,
  activeMinistries,
  selectedLabel,
}: SectionCardsProps) {
  const isGlobal = selectedLabel === "Todos los ministerios";

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card *:data-[slot=card]:shadow-xs dark:*:data-[slot=card]:bg-card">
      <Card className="@container/card">
        <CardHeader className="gap-1 pb-0">
          <CardDescription>Respuestas</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {totalResponses}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              Total
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="pt-1 text-xs text-muted-foreground">
          {selectedLabel}
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader className="gap-1 pb-0">
          <CardDescription>Promedio global</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {avgGlobal}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              /96
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="pt-1 text-xs text-muted-foreground">
          Escala total de 96 puntos
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader className="gap-1 pb-0">
          <CardDescription>Ministerios activos</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {activeMinistries}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              <IconTrendingUp />
              Activos
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="pt-1 text-xs text-muted-foreground">
          Cobertura ministerial
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader className="gap-1 pb-0">
          <CardDescription>Estado de enfoque</CardDescription>
          <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
            {isGlobal ? "General" : "Detalle"}
          </CardTitle>
          <CardAction>
            <Badge variant="outline">
              {isGlobal ? <IconTrendingUp /> : <IconTrendingDown />}
              {isGlobal ? "Global" : "Filtrado"}
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="pt-1 text-xs text-muted-foreground">
          Vista actual del dashboard
        </CardFooter>
      </Card>
    </div>
  );
}
